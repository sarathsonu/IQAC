from datetime import date

from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsCoordinatorOrAdmin, IsDeanOrAdmin, IsStaffUser

from .services.analyzer import analyze_uploaded_file
from .services.gdrive import (
    delete_file_from_drive,
    is_drive_configured,
    upload_file_to_drive,
)

from .models import (
    ApprovalHistoryLog,
    AuditDocument,
    AuditNotification,
    AuditTask,
    CoordinatorSettings,
    NaacCriterion,
    NaacSubCriterion,
)
from .serializers import (
    ApprovalHistoryLogSerializer,
    AuditDocumentSerializer,
    AuditNotificationSerializer,
    AuditTaskSerializer,
    CoordinatorSettingsSerializer,
    NaacCriterionSerializer,
    NaacSubCriterionSerializer,
)

User = get_user_model()


class StaffDashboardView(APIView):
    """Returns overview KPIs, recent tasks, deadlines, and notifications for Staff."""

    permission_classes = [IsStaffUser]

    def get(self, request):
        tasks = AuditTask.objects.filter(assigned_to=request.user)
        total = tasks.count()
        completed = tasks.filter(status=AuditTask.STATUS_COMPLETED).count()
        pending = tasks.filter(
            status__in=[
                AuditTask.STATUS_PENDING,
                AuditTask.STATUS_NOT_STARTED,
                AuditTask.STATUS_IN_PROGRESS,
            ]
        ).count()
        overdue = tasks.filter(status=AuditTask.STATUS_OVERDUE).count()
        in_progress = tasks.filter(status=AuditTask.STATUS_IN_PROGRESS).count()
        rejected = (
            tasks.exclude(status=AuditTask.STATUS_COMPLETED)
            .filter(documents__approval_status=AuditDocument.APPROVAL_REJECTED)
            .distinct()
            .count()
        )

        completion_pct = round((completed / total) * 100) if total else 0
        recent_tasks = AuditTaskSerializer(tasks[:5], many=True).data
        upcoming_deadlines = AuditTaskSerializer(
            tasks.filter(
                status__in=[
                    AuditTask.STATUS_PENDING,
                    AuditTask.STATUS_IN_PROGRESS,
                    AuditTask.STATUS_NOT_STARTED,
                ],
                due_date__gte=date.today(),
            )[:3],
            many=True,
        ).data
        overdue_tasks = AuditTaskSerializer(
            tasks.filter(status=AuditTask.STATUS_OVERDUE)[:3],
            many=True,
        ).data
        notifications = AuditNotification.objects.filter(user=request.user)
        unread_count = notifications.filter(is_read=False).count()

        return Response(
            {
                'kpis': {
                    'total': total,
                    'completed': completed,
                    'pending': pending,
                    'overdue': overdue,
                    'in_progress': in_progress,
                    'rejected': rejected,
                    'completion_pct': completion_pct,
                },
                'recent_tasks': recent_tasks,
                'upcoming_deadlines': upcoming_deadlines,
                'overdue_tasks': overdue_tasks,
                'recent_notifications': AuditNotificationSerializer(
                    notifications[:3], many=True
                ).data,
                'unread_notifications': unread_count,
            },
            status=status.HTTP_200_OK,
        )


class StaffTaskListView(APIView):
    """Lists all tasks assigned to the logged-in Staff member with optional filters."""

    permission_classes = [IsStaffUser]

    def get(self, request):
        qs = AuditTask.objects.filter(assigned_to=request.user).prefetch_related('documents')
        status_filter = request.query_params.get('status')
        criterion = request.query_params.get('criterion')
        search = request.query_params.get('search')

        if status_filter and status_filter != 'ALL':
            if status_filter == 'INCOMPLETE':
                qs = qs.exclude(status=AuditTask.STATUS_COMPLETED)
            elif status_filter == 'REJECTED':
                qs = (
                    qs.exclude(status=AuditTask.STATUS_COMPLETED)
                    .filter(documents__approval_status=AuditDocument.APPROVAL_REJECTED)
                    .distinct()
                )
            else:
                qs = qs.filter(status=status_filter)
        if criterion and criterion != 'ALL':
            qs = qs.filter(criterion__icontains=criterion)
        if search:
            qs = qs.filter(
                Q(task_code__icontains=search)
                | Q(title__icontains=search)
                | Q(criterion__icontains=search)
            )

        return Response(AuditTaskSerializer(qs, many=True).data, status=status.HTTP_200_OK)


class StaffTaskDetailView(APIView):
    """Retrieves a single task assigned to the logged-in Staff member."""

    permission_classes = [IsStaffUser]

    def get(self, request, task_code):
        task = get_object_or_404(
            AuditTask.objects.prefetch_related('documents'),
            task_code=task_code,
            assigned_to=request.user,
        )
        return Response(AuditTaskSerializer(task).data, status=status.HTTP_200_OK)


class StaffTaskUploadView(APIView):
    """Uploads supporting evidence to Google Drive, analyzes it in memory, and submits the task."""

    permission_classes = [IsStaffUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    MAX_UPLOAD_BYTES = 20 * 1024 * 1024  # 20 MB limit for Render free-tier memory

    def post(self, request, task_code):
        task = get_object_or_404(AuditTask, task_code=task_code, assigned_to=request.user)
        uploaded_file = request.FILES.get('file')
        file_name = uploaded_file.name if uploaded_file else request.data.get('file_name', '')
        if not file_name:
            return Response(
                {'detail': 'Please select a supporting file to upload.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if uploaded_file and uploaded_file.size > self.MAX_UPLOAD_BYTES:
            return Response(
                {'detail': 'File size must be under 20 MB.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ext = file_name.rsplit('.', 1)[-1].upper() if '.' in file_name else 'FILE'
        size_mb = (
            f'{uploaded_file.size / (1024 * 1024):.1f} MB'
            if uploaded_file
            else request.data.get('file_size_label', '1.0 MB')
        )

        extracted_metrics = {}
        drive_info = {'drive_file_id': '', 'web_view_link': ''}
        drive_status = 'not_configured'

        if uploaded_file:
            file_bytes = uploaded_file.read()
            extracted_metrics = analyze_uploaded_file(file_bytes, file_name)
            if is_drive_configured():
                try:
                    drive_info = upload_file_to_drive(
                        file_bytes=file_bytes,
                        file_name=file_name,
                        mime_type=getattr(uploaded_file, 'content_type', 'application/octet-stream'),
                    )
                    drive_status = 'uploaded'
                except Exception as exc:
                    return Response(
                        {'detail': f'Google Drive upload failed: {exc}'},
                        status=status.HTTP_502_BAD_GATEWAY,
                    )

        doc = AuditDocument.objects.create(
            file_name=file_name,
            criterion=task.criterion.split('·')[0].strip(),
            file_format=ext,
            file_size_label=size_mb,
            uploaded_by=request.user,
            task=task,
            drive_file_id=drive_info.get('drive_file_id', ''),
            web_view_link=drive_info.get('web_view_link', ''),
            extracted_metrics=extracted_metrics,
        )

        submit = str(request.data.get('submit', 'true')).lower() in ('true', '1', 'yes')
        if submit:
            task.status = AuditTask.STATUS_COMPLETED
            task.save(update_fields=['status'])

        coordinators = User.objects.filter(role__in=[User.ROLE_COORDINATOR, User.ROLE_ADMIN])
        for coord in coordinators:
            AuditNotification.objects.create(
                user=coord,
                title=f'New Document Submitted by {request.user.full_name or request.user.login_id}',
                description=f'{file_name} uploaded for {task.criterion} ({task.task_code})',
                sender_label=request.user.full_name or request.user.login_id,
                category=AuditNotification.CATEGORY_SUCCESS,
                action_route='/coordinator/approvals',
            )

        return Response(
            {
                'task': AuditTaskSerializer(task).data,
                'document': AuditDocumentSerializer(doc).data,
                'drive_status': drive_status,
            },
            status=status.HTTP_201_CREATED,
        )


class StaffDocumentListView(APIView):
    """Lists all documents uploaded by the logged-in Staff member."""

    permission_classes = [IsStaffUser]

    def get(self, request):
        docs = AuditDocument.objects.filter(uploaded_by=request.user).select_related('task')
        return Response(AuditDocumentSerializer(docs, many=True).data, status=status.HTTP_200_OK)


class StaffDocumentDetailView(APIView):
    """Deletes an uploaded document owned by the logged-in Staff member if still pending review."""

    permission_classes = [IsStaffUser]

    def delete(self, request, pk):
        doc = get_object_or_404(AuditDocument, pk=pk, uploaded_by=request.user)
        if doc.approval_status not in (
            AuditDocument.APPROVAL_PENDING_COORDINATOR,
            AuditDocument.APPROVAL_REJECTED,
        ):
            return Response(
                {'detail': 'Cannot delete a document already forwarded to or approved by the Dean.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if doc.drive_file_id:
            delete_file_from_drive(doc.drive_file_id)
        doc.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class StaffNotificationListView(APIView):
    """Lists notifications for the logged-in Staff member."""

    permission_classes = [IsStaffUser]

    def get(self, request):
        items = AuditNotification.objects.filter(user=request.user)
        return Response(
            {
                'unread_count': items.filter(is_read=False).count(),
                'results': AuditNotificationSerializer(items, many=True).data,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request):
        AuditNotification.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class StaffNotificationMarkAllReadView(APIView):
    """Marks all notifications as read for the logged-in Staff member."""

    permission_classes = [IsStaffUser]

    def post(self, request):
        AuditNotification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'unread_count': 0}, status=status.HTTP_200_OK)


class CoordinatorDashboardView(APIView):
    """Returns university-wide audit KPIs and department/faculty summaries for Coordinators."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        all_tasks = AuditTask.objects.all()
        total_tasks = all_tasks.count()
        completed_tasks = all_tasks.filter(status=AuditTask.STATUS_COMPLETED).count()
        pending_tasks = all_tasks.filter(status=AuditTask.STATUS_PENDING).count()
        in_progress_tasks = all_tasks.filter(status=AuditTask.STATUS_IN_PROGRESS).count()
        overdue_tasks = all_tasks.filter(status=AuditTask.STATUS_OVERDUE).count()
        completion_pct = round((completed_tasks / total_tasks) * 100) if total_tasks else 0

        total_faculty = User.objects.filter(role=User.ROLE_STAFF).count()

        dept_rows = (
            all_tasks.exclude(department='')
            .values('department')
            .annotate(
                total=Count('id'),
                completed=Count('id', filter=Q(status=AuditTask.STATUS_COMPLETED)),
            )
            .order_by('-completed')[:5]
        )
        department_progress = [
            {
                'department': row['department'],
                'total': row['total'],
                'completed': row['completed'],
                'pct': round((row['completed'] / row['total']) * 100) if row['total'] else 0,
            }
            for row in dept_rows
        ]

        faculty_rows = (
            User.objects.filter(role=User.ROLE_STAFF)
            .annotate(
                total=Count('assigned_tasks'),
                completed=Count(
                    'assigned_tasks',
                    filter=Q(assigned_tasks__status=AuditTask.STATUS_COMPLETED),
                ),
                pending=Count(
                    'assigned_tasks',
                    filter=Q(
                        assigned_tasks__status__in=[
                            AuditTask.STATUS_PENDING,
                            AuditTask.STATUS_OVERDUE,
                        ]
                    ),
                ),
                overdue=Count(
                    'assigned_tasks',
                    filter=Q(assigned_tasks__status=AuditTask.STATUS_OVERDUE),
                ),
            )
            .filter(total__gt=0)
        )

        faculty_list = [
            {
                'id': f.id,
                'full_name': f.full_name,
                'department': f.department or 'General',
                'total': f.total,
                'completed': f.completed,
                'pending': f.pending,
                'overdue': f.overdue,
                'pct': round((f.completed / f.total) * 100) if f.total else 0,
            }
            for f in faculty_rows
        ]

        highest_completion = sorted(faculty_list, key=lambda x: x['pct'], reverse=True)[:3]
        pending_faculty = sorted(
            [f for f in faculty_list if f['pending'] > 0],
            key=lambda x: x['pending'],
            reverse=True,
        )[:3]

        recent_documents = AuditDocumentSerializer(
            AuditDocument.objects.select_related('uploaded_by')[:4],
            many=True,
        ).data

        unread_notifications = AuditNotification.objects.filter(
            user=request.user, is_read=False
        ).count()

        return Response(
            {
                'kpis': {
                    'total_faculty': total_faculty,
                    'total_tasks': total_tasks,
                    'completed_tasks': completed_tasks,
                    'pending_tasks': pending_tasks,
                    'in_progress_tasks': in_progress_tasks,
                    'overdue_tasks': overdue_tasks,
                    'completion_pct': completion_pct,
                },
                'department_progress': department_progress,
                'highest_completion_faculty': highest_completion,
                'pending_faculty': pending_faculty,
                'recent_documents': recent_documents,
                'unread_notifications': unread_notifications,
            },
            status=status.HTTP_200_OK,
        )


class DeanDashboardView(APIView):
    """Returns school/university audit overview for Deans."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        tasks = AuditTask.objects.all()
        docs = AuditDocument.objects.select_related('uploaded_by', 'task').all()

        total_tasks = tasks.count()
        completed_tasks = tasks.filter(status=AuditTask.STATUS_COMPLETED).count()
        under_review_tasks = tasks.filter(status=AuditTask.STATUS_IN_PROGRESS).count()
        pending_tasks = tasks.filter(
            status__in=[
                AuditTask.STATUS_PENDING,
                AuditTask.STATUS_NOT_STARTED,
                AuditTask.STATUS_OVERDUE,
            ]
        ).count()
        overdue_tasks = tasks.filter(
            Q(status=AuditTask.STATUS_OVERDUE)
            | (
                Q(due_date__lt=date.today())
                & ~Q(status=AuditTask.STATUS_COMPLETED)
            )
        ).count()

        awaiting_dean_qs = docs.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_DEAN
        ).order_by('-coordinator_reviewed_at', '-uploaded_at')
        awaiting_dean_review = awaiting_dean_qs.count()
        coordinator_queue = docs.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_COORDINATOR
        ).count()
        rejected_resubmit = docs.filter(
            approval_status=AuditDocument.APPROVAL_REJECTED
        ).count()

        completion_pct = (
            round((completed_tasks / total_tasks) * 100) if total_tasks else 0
        )

        priority_approvals = []
        for doc in awaiting_dean_qs[:5]:
            faculty_name = (
                doc.uploaded_by.full_name or doc.uploaded_by.login_id
                if doc.uploaded_by
                else 'Faculty'
            )
            dept = (
                (doc.task.department if doc.task and doc.task.department else '')
                or (doc.uploaded_by.department if doc.uploaded_by else '')
                or 'General'
            )
            reviewed_dt = doc.coordinator_reviewed_at or doc.uploaded_at
            priority_approvals.append(
                {
                    'id': doc.id,
                    'title': doc.task.title if doc.task else doc.file_name,
                    'faculty': faculty_name,
                    'department': dept,
                    'approved_date': f"Approved {timezone.localtime(reviewed_dt).strftime('%d %b')}"
                    if reviewed_dt
                    else 'Pending',
                    'file_name': doc.file_name,
                    'web_view_link': doc.web_view_link,
                }
            )

        coordinator_user = User.objects.filter(
            role=User.ROLE_COORDINATOR, is_active=True
        ).first()
        settings_obj = CoordinatorSettings.objects.first()
        coord_name = (
            (coordinator_user.full_name or coordinator_user.login_id)
            if coordinator_user
            else (
                settings_obj.coordinator_name
                if settings_obj
                else 'IQAC Coordinator'
            )
        )
        total_docs = docs.count()
        level1_reviewed = docs.exclude(
            approval_status=AuditDocument.APPROVAL_PENDING_COORDINATOR
        ).count()
        sla_pct = round((level1_reviewed / total_docs) * 100) if total_docs else 100

        staff_qs = User.objects.filter(role=User.ROLE_STAFF, is_active=True)
        faculty_count = staff_qs.count()
        dept_count = (
            staff_qs.exclude(department='')
            .values('department')
            .distinct()
            .count()
        )

        return Response(
            {
                'kpis': {
                    'completion_pct': completion_pct,
                    'completed_tasks': completed_tasks,
                    'total_tasks': total_tasks,
                    'awaiting_dean_review': awaiting_dean_review,
                    'coordinator_queue': coordinator_queue,
                    'rejected_resubmit': rejected_resubmit,
                    'under_review_tasks': under_review_tasks,
                    'pending_tasks': pending_tasks,
                },
                'priority_approvals': priority_approvals,
                'coordinator_status': {
                    'sla': f'{sla_pct}% SLA',
                    'name': coord_name,
                    'summary': f'{level1_reviewed} / {total_docs} first-level reviews completed',
                },
                'faculty_status': {
                    'badge': f'{faculty_count} Faculty',
                    'summary': f'{dept_count} departments · {overdue_tasks} overdue tasks requiring follow-up',
                },
                'unread_notifications': AuditNotification.objects.filter(
                    user=request.user, is_read=False
                ).count(),
            },
            status=status.HTTP_200_OK,
        )


DEFAULT_CRITERIA = [
    ('CR-I', 'Criterion I', 'Curricular Aspects', 150, 1),
    ('CR-II', 'Criterion II', 'Teaching-Learning & Evaluation', 200, 2),
    ('CR-III', 'Criterion III', 'Research, Innovations & Extension', 250, 3),
    ('CR-IV', 'Criterion IV', 'Infrastructure & Learning Resources', 100, 4),
    ('CR-V', 'Criterion V', 'Student Support & Progression', 140, 5),
    ('CR-VI', 'Criterion VI', 'Governance, Leadership & Management', 100, 6),
    ('CR-VII', 'Criterion VII', 'Institutional Values & Best Practices', 100, 7),
]


def _ensure_default_criteria():
    if not NaacCriterion.objects.exists():
        for code, short_label, name, weightage, order in DEFAULT_CRITERIA:
            NaacCriterion.objects.get_or_create(
                code=code,
                defaults={
                    'short_label': short_label,
                    'name': name,
                    'weightage_points': weightage,
                    'order': order,
                },
            )


def _next_task_code():
    count = AuditTask.objects.count() + 101
    code = f'IQAC-{count}'
    while AuditTask.objects.filter(task_code=code).exists():
        count += 1
        code = f'IQAC-{count}'
    return code


class CoordinatorTaskListCreateView(APIView):
    """Lists all assigned tasks with filters and creates tasks for one, multiple, or department faculty."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        qs = AuditTask.objects.select_related('assigned_to').prefetch_related('documents')
        faculty_id = request.query_params.get('faculty_id')
        department = request.query_params.get('department')
        criterion = request.query_params.get('criterion')
        status_filter = request.query_params.get('status')
        priority = request.query_params.get('priority')
        deadline = request.query_params.get('deadline')

        if faculty_id and faculty_id != 'ALL':
            qs = qs.filter(assigned_to_id=faculty_id)
        if department and department != 'ALL':
            qs = qs.filter(department__iexact=department)
        if criterion and criterion != 'ALL':
            qs = qs.filter(criterion__icontains=criterion)
        if status_filter and status_filter != 'ALL':
            qs = qs.filter(status=status_filter)
        if priority and priority != 'ALL':
            qs = qs.filter(priority=priority)
        if deadline:
            qs = qs.filter(due_date=deadline)

        return Response(AuditTaskSerializer(qs, many=True).data, status=status.HTTP_200_OK)

    def post(self, request):
        title = (request.data.get('title') or '').strip()
        description = (request.data.get('description') or '').strip()
        due_date = request.data.get('due_date')
        if not title or not due_date:
            return Response(
                {'detail': 'Title and submission deadline are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        scope = (request.data.get('scope') or 'ONE').upper()
        faculty_ids = request.data.get('faculty_ids') or []
        faculty_id = request.data.get('faculty_id')
        department = (request.data.get('department') or '').strip()

        if scope == 'ONE' and faculty_id:
            targets = list(User.objects.filter(id=faculty_id, role=User.ROLE_STAFF))
        elif scope == 'MULTIPLE' and faculty_ids:
            targets = list(User.objects.filter(id__in=faculty_ids, role=User.ROLE_STAFF))
        elif scope == 'DEPARTMENT' and department:
            targets = list(User.objects.filter(department__iexact=department, role=User.ROLE_STAFF))
        else:
            targets = []

        if not targets:
            return Response(
                {'detail': 'No matching staff/faculty members found for the selected scope.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        criterion = (request.data.get('criterion') or 'Criterion I').strip()
        sub_criterion = (request.data.get('sub_criterion') or '').strip()
        instructions = (request.data.get('instructions') or '').strip()
        assigned_date = request.data.get('assigned_date') or date.today()
        priority = (request.data.get('priority') or AuditTask.PRIORITY_MEDIUM).upper()
        task_status = (request.data.get('status') or AuditTask.STATUS_PENDING).upper()
        req_docs = request.data.get('required_documents') or []
        if isinstance(req_docs, str):
            req_docs = [d.strip() for d in req_docs.split(',') if d.strip()]

        created_tasks = []
        for target in targets:
            task = AuditTask.objects.create(
                task_code=_next_task_code(),
                title=title,
                criterion=criterion,
                sub_criterion=sub_criterion,
                description=description,
                instructions=instructions,
                assigned_to=target,
                assigned_by=request.user.full_name or request.user.login_id,
                assigned_date=assigned_date,
                department=target.department or department,
                due_date=due_date,
                priority=priority,
                status=task_status,
                required_documents=req_docs,
            )
            created_tasks.append(task)
            if task_status != AuditTask.STATUS_DRAFT:
                AuditNotification.objects.create(
                    user=target,
                    title=f'New task assigned: {title}',
                    description=f'{criterion} · Due {due_date}',
                    sender_label=request.user.full_name or 'IQAC Coordinator',
                    category=AuditNotification.CATEGORY_ASSIGNED,
                    action_route=f'/staff/tasks/{task.task_code}',
                )

        return Response(
            AuditTaskSerializer(created_tasks, many=True).data,
            status=status.HTTP_201_CREATED,
        )


class CoordinatorTaskDetailView(APIView):
    """Retrieve, update, or delete an assigned task."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request, task_code):
        task = get_object_or_404(
            AuditTask.objects.select_related('assigned_to').prefetch_related('documents'),
            task_code=task_code,
        )
        return Response(AuditTaskSerializer(task).data, status=status.HTTP_200_OK)

    def patch(self, request, task_code):
        task = get_object_or_404(AuditTask, task_code=task_code)
        for field in ['title', 'description', 'criterion', 'sub_criterion', 'instructions', 'due_date']:
            if field in request.data:
                setattr(task, field, request.data[field])
        if 'priority' in request.data:
            task.priority = str(request.data['priority']).upper()
        if 'status' in request.data:
            task.status = str(request.data['status']).upper()
        if 'faculty_id' in request.data and request.data['faculty_id']:
            faculty = get_object_or_404(User, id=request.data['faculty_id'], role=User.ROLE_STAFF)
            task.assigned_to = faculty
            task.department = faculty.department
        if 'required_documents' in request.data:
            req_docs = request.data['required_documents']
            if isinstance(req_docs, str):
                req_docs = [d.strip() for d in req_docs.split(',') if d.strip()]
            task.required_documents = req_docs
        task.save()
        return Response(AuditTaskSerializer(task).data, status=status.HTTP_200_OK)

    def delete(self, request, task_code):
        task = get_object_or_404(AuditTask, task_code=task_code)
        task.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CoordinatorMasterDashboardView(APIView):
    """Returns university-wide readiness KPIs and full faculty compliance matrix."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        all_tasks = AuditTask.objects.all()
        total = all_tasks.count()
        completed = all_tasks.filter(status=AuditTask.STATUS_COMPLETED).count()
        in_progress = all_tasks.filter(status=AuditTask.STATUS_IN_PROGRESS).count()
        pending = all_tasks.filter(
            status__in=[AuditTask.STATUS_PENDING, AuditTask.STATUS_NOT_STARTED]
        ).count()
        overdue = all_tasks.filter(status=AuditTask.STATUS_OVERDUE).count()
        readiness_pct = round((completed / total) * 100) if total else 0

        faculty_qs = (
            User.objects.filter(role=User.ROLE_STAFF)
            .annotate(
                assigned=Count('assigned_tasks'),
                completed_count=Count(
                    'assigned_tasks',
                    filter=Q(assigned_tasks__status=AuditTask.STATUS_COMPLETED),
                ),
                pending_count=Count(
                    'assigned_tasks',
                    filter=Q(
                        assigned_tasks__status__in=[
                            AuditTask.STATUS_PENDING,
                            AuditTask.STATUS_NOT_STARTED,
                            AuditTask.STATUS_IN_PROGRESS,
                        ]
                    ),
                ),
                overdue_count=Count(
                    'assigned_tasks',
                    filter=Q(assigned_tasks__status=AuditTask.STATUS_OVERDUE),
                ),
            )
            .order_by('full_name')
        )

        matrix = []
        for f in faculty_qs:
            pct = round((f.completed_count / f.assigned) * 100) if f.assigned else 0
            if f.assigned > 0 and f.completed_count == f.assigned:
                row_status = 'Completed'
            elif f.overdue_count > 0:
                row_status = 'Overdue'
            elif pct >= 75:
                row_status = 'In Progress'
            else:
                row_status = 'Pending'
            matrix.append(
                {
                    'id': f.id,
                    'employee_id': f.employee_id or f.login_id,
                    'full_name': f.full_name,
                    'department': f.department or 'General',
                    'assigned': f.assigned,
                    'completed': f.completed_count,
                    'pending': f.pending_count,
                    'overdue': f.overdue_count,
                    'pct': pct,
                    'status': row_status,
                }
            )

        return Response(
            {
                'kpis': {
                    'readiness_pct': readiness_pct,
                    'total_assigned': total,
                    'total_faculty': faculty_qs.count(),
                    'completed': completed,
                    'in_progress': in_progress,
                    'pending': pending,
                    'overdue': overdue,
                },
                'faculty_matrix': matrix,
            },
            status=status.HTTP_200_OK,
        )


class CoordinatorFacultyProgressView(APIView):
    """Returns individual faculty profile, task stats, and deliverables; POST sends reminder."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request, pk):
        faculty = get_object_or_404(User, pk=pk, role=User.ROLE_STAFF)
        tasks = AuditTask.objects.filter(assigned_to=faculty).prefetch_related('documents')
        total = tasks.count()
        completed = tasks.filter(status=AuditTask.STATUS_COMPLETED).count()
        pending = tasks.filter(
            status__in=[
                AuditTask.STATUS_PENDING,
                AuditTask.STATUS_NOT_STARTED,
                AuditTask.STATUS_IN_PROGRESS,
            ]
        ).count()
        overdue = tasks.filter(status=AuditTask.STATUS_OVERDUE).count()
        pct = round((completed / total) * 100) if total else 0

        return Response(
            {
                'faculty': {
                    'id': faculty.id,
                    'employee_id': faculty.employee_id or faculty.login_id,
                    'full_name': faculty.full_name,
                    'designation': faculty.designation or 'Faculty Member',
                    'department': faculty.department or 'General',
                    'email': faculty.email,
                },
                'kpis': {
                    'assigned': total,
                    'completed': completed,
                    'pending': pending,
                    'overdue': overdue,
                    'pct': pct,
                },
                'tasks': AuditTaskSerializer(tasks, many=True).data,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, pk):
        faculty = get_object_or_404(User, pk=pk, role=User.ROLE_STAFF)
        AuditNotification.objects.create(
            user=faculty,
            title='IQAC Audit Reminder',
            description='Please review and submit your pending NAAC deliverables.',
            sender_label=request.user.full_name or 'IQAC Coordinator',
            category=AuditNotification.CATEGORY_DEADLINE,
            action_route='/staff/pending',
        )
        return Response({'detail': f'Reminder sent to {faculty.full_name}.'}, status=status.HTTP_201_CREATED)


class CoordinatorDepartmentProgressView(APIView):
    """Returns department-wise completion metrics computed from Staff & AuditTasks."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        staff_depts = set(
            User.objects.filter(role=User.ROLE_STAFF)
            .exclude(department='')
            .values_list('department', flat=True)
        )
        task_depts = set(
            AuditTask.objects.exclude(department='').values_list('department', flat=True)
        )
        all_depts = sorted(staff_depts | task_depts)

        rows = []
        for dept in all_depts:
            dept_tasks = AuditTask.objects.filter(department__iexact=dept)
            assigned = dept_tasks.count()
            completed = dept_tasks.filter(status=AuditTask.STATUS_COMPLETED).count()
            pending = dept_tasks.filter(
                status__in=[
                    AuditTask.STATUS_PENDING,
                    AuditTask.STATUS_NOT_STARTED,
                    AuditTask.STATUS_IN_PROGRESS,
                ]
            ).count()
            overdue = dept_tasks.filter(status=AuditTask.STATUS_OVERDUE).count()
            faculty_count = User.objects.filter(
                role=User.ROLE_STAFF, department__iexact=dept
            ).count()
            pct = round((completed / assigned) * 100) if assigned else 0
            rows.append(
                {
                    'name': dept,
                    'faculty_count': faculty_count,
                    'assigned': assigned,
                    'completed': completed,
                    'pending': pending,
                    'overdue': overdue,
                    'pct': pct,
                }
            )
        rows.sort(key=lambda r: r['pct'], reverse=True)
        return Response(rows, status=status.HTTP_200_OK)


class CoordinatorCriteriaListView(APIView):
    """Lists all NAAC criteria with computed key indicator and task completion counts."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        _ensure_default_criteria()
        criteria = NaacCriterion.objects.prefetch_related('sub_criteria').all()
        return Response(NaacCriterionSerializer(criteria, many=True).data, status=status.HTTP_200_OK)


class CoordinatorCriterionDetailView(APIView):
    """Returns a single NAAC criterion and its sub-criteria."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request, code):
        _ensure_default_criteria()
        criterion = get_object_or_404(
            NaacCriterion.objects.prefetch_related('sub_criteria'),
            code=code,
        )
        return Response(NaacCriterionSerializer(criterion).data, status=status.HTTP_200_OK)


class CoordinatorSubCriterionCreateView(APIView):
    """Adds a new Key Indicator / Sub-Criterion under a NAAC criterion."""

    permission_classes = [IsCoordinatorOrAdmin]

    def post(self, request):
        _ensure_default_criteria()
        criterion_code = request.data.get('criterion_code')
        criterion = get_object_or_404(NaacCriterion, code=criterion_code)
        code = (request.data.get('code') or '').strip()
        title = (request.data.get('title') or '').strip()
        lead_department = (request.data.get('lead_department') or '').strip()
        target_count = int(request.data.get('target_count') or 10)
        if not code or not title:
            return Response(
                {'detail': 'Key Indicator code and title are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        sub = NaacSubCriterion.objects.create(
            criterion=criterion,
            code=code,
            title=title,
            lead_department=lead_department,
            target_count=max(target_count, 1),
        )
        return Response(NaacSubCriterionSerializer(sub).data, status=status.HTTP_201_CREATED)


class CoordinatorRepositoryView(APIView):
    """Lists all uploaded evidence documents across the university with filters."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        qs = AuditDocument.objects.select_related('uploaded_by', 'task').all()
        search = (request.query_params.get('search') or '').strip()
        department = request.query_params.get('department')
        criterion = request.query_params.get('criterion')
        file_format = request.query_params.get('format')

        if search:
            qs = qs.filter(
                Q(file_name__icontains=search) | Q(uploaded_by__full_name__icontains=search)
            )
        if department and department != 'ALL':
            qs = qs.filter(uploaded_by__department__iexact=department)
        if criterion and criterion != 'ALL':
            qs = qs.filter(criterion__icontains=criterion)
        if file_format and file_format != 'ALL':
            qs = qs.filter(file_format__iexact=file_format)

        return Response(AuditDocumentSerializer(qs, many=True).data, status=status.HTTP_200_OK)


class CoordinatorReportsView(APIView):
    """Returns SSR readiness KPIs and monthly submission trend from DB."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        total_tasks = AuditTask.objects.count()
        completed_tasks = AuditTask.objects.filter(status=AuditTask.STATUS_COMPLETED).count()
        overdue_tasks = AuditTask.objects.filter(status=AuditTask.STATUS_OVERDUE).count()
        verified_files = AuditDocument.objects.filter(
            approval_status=AuditDocument.APPROVAL_APPROVED
        ).count()
        awaiting_review = AuditDocument.objects.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_COORDINATOR
        ).count()
        readiness_pct = round((completed_tasks / total_tasks) * 100) if total_tasks else 0

        monthly_qs = (
            AuditDocument.objects.annotate(month=TruncMonth('uploaded_at'))
            .values('month')
            .annotate(count=Count('id'))
            .order_by('month')
        )
        monthly = [
            {
                'month': row['month'].strftime('%b') if row['month'] else '',
                'count': row['count'],
            }
            for row in monthly_qs
        ]

        return Response(
            {
                'kpis': {
                    'readiness_pct': readiness_pct,
                    'completed_tasks': completed_tasks,
                    'total_tasks': total_tasks,
                    'verified_files': verified_files,
                    'awaiting_review': awaiting_review,
                    'overdue_tasks': overdue_tasks,
                },
                'monthly_submissions': monthly,
            },
            status=status.HTTP_200_OK,
        )


class CoordinatorNotificationListView(APIView):
    """Lists notifications for the Coordinator and supports marking read."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        items = AuditNotification.objects.filter(user=request.user)
        return Response(
            {
                'unread_count': items.filter(is_read=False).count(),
                'results': AuditNotificationSerializer(items, many=True).data,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request):
        AuditNotification.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    def post(self, request):
        notif_id = request.data.get('id')
        if notif_id:
            AuditNotification.objects.filter(user=request.user, id=notif_id).update(is_read=True)
        else:
            AuditNotification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        unread = AuditNotification.objects.filter(user=request.user, is_read=False).count()
        return Response({'unread_count': unread}, status=status.HTTP_200_OK)

    def delete(self, request):
        AuditNotification.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CoordinatorSettingsView(APIView):
    """Gets and updates CoordinatorSettings."""

    permission_classes = [IsCoordinatorOrAdmin]

    def _get_settings(self, user):
        obj, _ = CoordinatorSettings.objects.get_or_create(
            id=1,
            defaults={
                'coordinator_name': user.full_name or 'Prof. Arvind Deshmukh',
                'coordinator_login_id': user.login_id or 'IQAC-ADM-001',
            },
        )
        return obj

    def get(self, request):
        obj = self._get_settings(request.user)
        return Response(CoordinatorSettingsSerializer(obj).data, status=status.HTTP_200_OK)

    def put(self, request):
        obj = self._get_settings(request.user)
        serializer = CoordinatorSettingsSerializer(obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class CoordinatorApprovalQueueView(APIView):
    """Lists submitted documents by approval stage and recent approval history."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        docs = AuditDocument.objects.select_related('uploaded_by', 'task').all()
        history = ApprovalHistoryLog.objects.select_related('document').all()[:15]
        return Response(
            {
                'counts': {
                    'all': docs.count(),
                    'pending_coordinator': docs.filter(
                        approval_status=AuditDocument.APPROVAL_PENDING_COORDINATOR
                    ).count(),
                    'pending_dean': docs.filter(
                        approval_status=AuditDocument.APPROVAL_PENDING_DEAN
                    ).count(),
                    'rejected': docs.filter(
                        approval_status=AuditDocument.APPROVAL_REJECTED
                    ).count(),
                    'approved': docs.filter(
                        approval_status=AuditDocument.APPROVAL_APPROVED
                    ).count(),
                },
                'items': AuditDocumentSerializer(docs, many=True).data,
                'history': ApprovalHistoryLogSerializer(history, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class CoordinatorApprovalDecisionView(APIView):
    """Allows Coordinator to approve (forward to Dean) or reject a submitted document."""

    permission_classes = [IsCoordinatorOrAdmin]

    def post(self, request, pk):
        doc = get_object_or_404(AuditDocument, pk=pk)
        decision = (request.data.get('decision') or '').lower()
        comment = (request.data.get('comment') or '').strip()
        actor = request.user.full_name or request.user.login_id

        if decision == 'approve':
            doc.approval_status = AuditDocument.APPROVAL_PENDING_DEAN
            doc.coordinator_comment = comment or 'Verified against NAAC criteria. Forwarded to Dean.'
            doc.coordinator_reviewed_by = actor
            doc.coordinator_reviewed_at = timezone.now()
            doc.save()
            ApprovalHistoryLog.objects.create(
                document=doc,
                actor_name=actor,
                actor_role='COORDINATOR',
                action=ApprovalHistoryLog.ACTION_APPROVED,
                comment=doc.coordinator_comment,
            )
            for dean_user in User.objects.filter(role=User.ROLE_DEAN, is_active=True):
                AuditNotification.objects.create(
                    user=dean_user,
                    title=f'Ready for Dean Review: {doc.file_name}',
                    description=f'Forwarded by {actor}: {doc.coordinator_comment}',
                    sender_label=actor,
                    category=AuditNotification.CATEGORY_ASSIGNED,
                    action_route='/dean/approvals',
                )
        elif decision == 'reject':
            reason = comment or 'Returned for corrections.'
            if doc.drive_file_id:
                delete_file_from_drive(doc.drive_file_id)
                doc.drive_file_id = ''
                doc.web_view_link = ''
            doc.approval_status = AuditDocument.APPROVAL_REJECTED
            doc.coordinator_comment = reason
            doc.coordinator_reviewed_by = actor
            doc.coordinator_reviewed_at = timezone.now()
            doc.save()
            if doc.task:
                doc.task.status = AuditTask.STATUS_PENDING
                doc.task.save(update_fields=['status'])
            ApprovalHistoryLog.objects.create(
                document=doc,
                actor_name=actor,
                actor_role='COORDINATOR',
                action=ApprovalHistoryLog.ACTION_REJECTED,
                comment=reason,
            )
            if doc.uploaded_by:
                AuditNotification.objects.create(
                    user=doc.uploaded_by,
                    title=f'Submission Returned: {doc.file_name}',
                    description=f'Returned by {actor}: {reason}. Task has been reassigned for resubmission.',
                    sender_label=actor,
                    category=AuditNotification.CATEGORY_ASSIGNED,
                    action_route='/staff/tasks',
                )
        else:
            return Response(
                {'detail': 'Decision must be "approve" or "reject".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(AuditDocumentSerializer(doc).data, status=status.HTTP_200_OK)


def _fmt_dt(dt):
    if not dt:
        return '—'
    return timezone.localtime(dt).strftime('%d %b %Y · %I:%M %p')


def _fmt_short_date(dt):
    if not dt:
        return '—'
    return timezone.localtime(dt).strftime('%d %b %Y')


def _doc_faculty_and_dept(doc):
    faculty = (
        (doc.uploaded_by.full_name or doc.uploaded_by.login_id)
        if doc.uploaded_by
        else 'Faculty'
    )
    department = (
        (doc.task.department if doc.task and doc.task.department else '')
        or (doc.uploaded_by.department if doc.uploaded_by else '')
        or 'General'
    )
    return faculty, department


def _serialize_dean_approval_item(doc):
    faculty, department = _doc_faculty_and_dept(doc)
    coord_by = doc.coordinator_reviewed_by or 'Coordinator'
    coord_dt = doc.coordinator_reviewed_at or doc.uploaded_at
    return {
        'id': doc.id,
        'doc_code': f'DOC-{doc.id:03d}',
        'faculty': faculty,
        'department': department,
        'title': doc.task.title if doc.task else doc.file_name,
        'file_name': doc.file_name,
        'criterion': doc.criterion,
        'web_view_link': doc.web_view_link,
        'coordinator_review': f'Approved by {coord_by}'
        if doc.coordinator_reviewed_at
        else 'Pending Coordinator Review',
        'coordinator_comment': doc.coordinator_comment,
        'reviewed_at': _fmt_dt(coord_dt),
        'dean_review': doc.dean_reviewed_by,
        'dean_reviewed_at': _fmt_dt(doc.dean_reviewed_at),
        'reason': doc.dean_comment or doc.coordinator_comment,
        'approval_status': doc.approval_status,
    }


def _build_trail_card(doc):
    faculty, _ = _doc_faculty_and_dept(doc)
    coord_by = doc.coordinator_reviewed_by or 'Coordinator'
    coord_dt = _fmt_dt(doc.coordinator_reviewed_at)
    dean_by = doc.dean_reviewed_by or 'Dean'
    dean_dt = _fmt_dt(doc.dean_reviewed_at)

    if doc.approval_status == AuditDocument.APPROVAL_APPROVED:
        badge = 'Fully Approved (Completed)'
        badge_type = 'approved'
        trail = (
            f'Stage 1: Uploaded ({_fmt_dt(doc.uploaded_at)}) → '
            f'Stage 2: Approved by {coord_by} ({coord_dt}) → '
            f'Stage 3: Approved by {dean_by} ({dean_dt}: "{doc.dean_comment or "Final sign-off granted"}").'
        )
    elif doc.approval_status == AuditDocument.APPROVAL_REJECTED:
        if doc.dean_reviewed_at:
            badge = 'Rejected by Dean'
            trail = (
                f'Stage 1: Uploaded ({_fmt_dt(doc.uploaded_at)}) → '
                f'Stage 2: Approved by {coord_by} ({coord_dt}) → '
                f'Stage 3: Rejected by {dean_by} ({dean_dt}: "{doc.dean_comment or "Returned for corrections"}").'
            )
        else:
            badge = 'Rejected by Coordinator'
            trail = (
                f'Stage 1: Uploaded ({_fmt_dt(doc.uploaded_at)}) → '
                f'Stage 2: Rejected by {coord_by} ({coord_dt}: "{doc.coordinator_comment or "Returned for corrections"}").'
            )
        badge_type = 'rejected'
    elif doc.approval_status == AuditDocument.APPROVAL_PENDING_DEAN:
        badge = 'Awaiting Dean Sign-Off'
        badge_type = 'pending'
        trail = (
            f'Stage 1: Uploaded ({_fmt_dt(doc.uploaded_at)}) → '
            f'Stage 2: Approved by {coord_by} ({coord_dt}) → '
            f'Stage 3: Pending Dean Review.'
        )
    else:
        badge = 'Pending Coordinator'
        badge_type = 'pending'
        trail = f'Stage 1: Uploaded ({_fmt_dt(doc.uploaded_at)}) → Stage 2: Pending Coordinator Review.'

    return {
        'id': doc.id,
        'header': f'{doc.file_name} · Uploaded by {faculty} (Faculty)',
        'badge': badge,
        'badgeType': badge_type,
        'trail': trail,
    }


class DeanApprovalQueueView(APIView):
    """Lists pending, approved, and rejected submissions plus audit trail for the Dean."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        docs = AuditDocument.objects.select_related('uploaded_by', 'task').all()
        pending = docs.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_DEAN
        ).order_by('-coordinator_reviewed_at', '-uploaded_at')
        approved = docs.filter(
            approval_status=AuditDocument.APPROVAL_APPROVED
        ).order_by('-dean_reviewed_at', '-uploaded_at')
        rejected = docs.filter(
            approval_status=AuditDocument.APPROVAL_REJECTED
        ).order_by('-dean_reviewed_at', '-coordinator_reviewed_at', '-uploaded_at')
        trail_docs = docs.order_by('-uploaded_at')[:20]

        return Response(
            {
                'pending': [_serialize_dean_approval_item(d) for d in pending],
                'approved': [_serialize_dean_approval_item(d) for d in approved],
                'rejected': [_serialize_dean_approval_item(d) for d in rejected],
                'trail_cards': [_build_trail_card(d) for d in trail_docs],
            },
            status=status.HTTP_200_OK,
        )


class DeanApprovalDecisionView(APIView):
    """Allows Dean to grant final approval (completing the task) or reject with comments."""

    permission_classes = [IsDeanOrAdmin]

    def post(self, request, pk):
        doc = get_object_or_404(
            AuditDocument.objects.select_related('uploaded_by', 'task'), pk=pk
        )
        decision = (request.data.get('decision') or '').lower()
        comment = (request.data.get('comment') or '').strip()
        actor = request.user.full_name or request.user.login_id

        if decision == 'approve':
            final_comment = comment or 'Final sign-off granted.'
            doc.approval_status = AuditDocument.APPROVAL_APPROVED
            doc.dean_comment = final_comment
            doc.dean_reviewed_by = actor
            doc.dean_reviewed_at = timezone.now()
            doc.save()

            if doc.task:
                doc.task.status = AuditTask.STATUS_COMPLETED
                doc.task.save(update_fields=['status'])

            ApprovalHistoryLog.objects.create(
                document=doc,
                actor_name=actor,
                actor_role='DEAN',
                action=ApprovalHistoryLog.ACTION_APPROVED,
                comment=final_comment,
            )
            if doc.uploaded_by:
                AuditNotification.objects.create(
                    user=doc.uploaded_by,
                    title=f'Document Fully Approved: {doc.file_name}',
                    description=f'Final approval granted by {actor}: {final_comment}',
                    sender_label=actor,
                    category=AuditNotification.CATEGORY_SUCCESS,
                    action_route='/staff/documents',
                )
        elif decision == 'reject':
            reason = comment or 'Returned for corrections.'
            if doc.drive_file_id:
                delete_file_from_drive(doc.drive_file_id)
                doc.drive_file_id = ''
                doc.web_view_link = ''
            doc.approval_status = AuditDocument.APPROVAL_REJECTED
            doc.dean_comment = reason
            doc.dean_reviewed_by = actor
            doc.dean_reviewed_at = timezone.now()
            doc.save()

            if doc.task:
                doc.task.status = AuditTask.STATUS_PENDING
                doc.task.save(update_fields=['status'])

            ApprovalHistoryLog.objects.create(
                document=doc,
                actor_name=actor,
                actor_role='DEAN',
                action=ApprovalHistoryLog.ACTION_REJECTED,
                comment=reason,
            )
            if doc.uploaded_by:
                AuditNotification.objects.create(
                    user=doc.uploaded_by,
                    title=f'Returned by Dean: {doc.file_name}',
                    description=f'Returned by {actor}: {reason}. Task has been reopened for resubmission.',
                    sender_label=actor,
                    category=AuditNotification.CATEGORY_ASSIGNED,
                    action_route='/staff/tasks',
                )
        else:
            return Response(
                {'detail': 'Decision must be "approve" or "reject".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                'item': _serialize_dean_approval_item(doc),
                'trail_card': _build_trail_card(doc),
            },
            status=status.HTTP_200_OK,
        )


class DeanApprovedDocumentsView(APIView):
    """Lists double-approved documents across the institution."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        approved_qs = (
            AuditDocument.objects.select_related('uploaded_by', 'task')
            .filter(approval_status=AuditDocument.APPROVAL_APPROVED)
            .order_by('-dean_reviewed_at', '-uploaded_at')
        )
        awaiting_dean_review = AuditDocument.objects.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_DEAN
        ).count()
        total_tasks = AuditTask.objects.count()

        items = []
        for doc in approved_qs:
            faculty, department = _doc_faculty_and_dept(doc)
            fmt = doc.file_format or (
                doc.file_name.rsplit('.', 1)[-1].upper()
                if '.' in doc.file_name
                else 'FILE'
            )
            size_part = f' · {doc.file_size_label}' if doc.file_size_label else ''
            items.append(
                {
                    'id': doc.id,
                    'doc_code': f'DOC-{doc.id:03d}',
                    'title': doc.task.title if doc.task else doc.file_name,
                    'meta': f'{doc.criterion} · {fmt}{size_part}',
                    'criterion': doc.criterion,
                    'file_name': doc.file_name,
                    'web_view_link': doc.web_view_link,
                    'faculty': faculty,
                    'department': department,
                    'coord_date': _fmt_short_date(
                        doc.coordinator_reviewed_at or doc.uploaded_at
                    ),
                    'coord_by': doc.coordinator_reviewed_by or 'Coordinator',
                    'dean_date': _fmt_short_date(doc.dean_reviewed_at),
                    'dean_by': doc.dean_reviewed_by or 'Dean',
                    'action_label': 'View Details',
                }
            )

        return Response(
            {
                'awaiting_dean_review': awaiting_dean_review,
                'total_tasks': total_tasks,
                'approved_count': len(items),
                'items': items,
            },
            status=status.HTTP_200_OK,
        )


class DeanRejectedDocumentsView(APIView):
    """Lists documents rejected at Coordinator or Dean level."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        rejected_qs = (
            AuditDocument.objects.select_related('uploaded_by', 'task')
            .filter(approval_status=AuditDocument.APPROVAL_REJECTED)
            .order_by('-dean_reviewed_at', '-coordinator_reviewed_at', '-uploaded_at')
        )
        awaiting_dean_review = AuditDocument.objects.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_DEAN
        ).count()

        items = []
        for doc in rejected_qs:
            faculty, department = _doc_faculty_and_dept(doc)
            is_dean = bool(doc.dean_reviewed_at)
            reviewer = (
                (doc.dean_reviewed_by or 'Dean')
                if is_dean
                else (doc.coordinator_reviewed_by or 'Coordinator')
            )
            reviewed_dt = _fmt_short_date(
                doc.dean_reviewed_at if is_dean else doc.coordinator_reviewed_at
            )
            task_status = doc.task.status if doc.task else AuditTask.STATUS_PENDING
            is_resubmitted = task_status == AuditTask.STATUS_IN_PROGRESS
            items.append(
                {
                    'id': doc.id,
                    'doc_code': f'DOC-{doc.id:03d}',
                    'level': 'DEAN' if is_dean else 'COORDINATOR',
                    'level_badge': 'Level 2: Dean Rejected'
                    if is_dean
                    else 'Level 1: Coordinator Rejected',
                    'status_badge': 'Resubmitted for Review'
                    if is_resubmitted
                    else 'Awaiting Faculty Resubmission',
                    'status_tone': 'blue' if is_resubmitted else 'amber',
                    'title': doc.task.title if doc.task else doc.file_name,
                    'meta': f'{faculty} · {department} · {doc.criterion} · Returned {reviewed_dt}',
                    'comment_label': f'{"Dean" if is_dean else "Coordinator"} Comment ({reviewer}):',
                    'comment': (
                        doc.dean_comment if is_dean else doc.coordinator_comment
                    )
                    or 'Returned for corrections.',
                }
            )

        return Response(
            {
                'awaiting_dean_review': awaiting_dean_review,
                'items': items,
            },
            status=status.HTTP_200_OK,
        )


class DeanNotificationListView(APIView):
    """Lists notifications for the Dean and supports marking read or clearing all."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        items = AuditNotification.objects.filter(user=request.user)
        return Response(
            {
                'unread_count': items.filter(is_read=False).count(),
                'results': AuditNotificationSerializer(items, many=True).data,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        notif_id = request.data.get('id')
        if notif_id:
            AuditNotification.objects.filter(user=request.user, id=notif_id).update(is_read=True)
        else:
            AuditNotification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        unread = AuditNotification.objects.filter(user=request.user, is_read=False).count()
        return Response({'unread_count': unread}, status=status.HTTP_200_OK)

    def delete(self, request):
        AuditNotification.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class DeanApprovalHistoryView(APIView):
    """Chronological two-level approval history log for Deans."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        logs = ApprovalHistoryLog.objects.select_related(
            'document', 'document__uploaded_by', 'document__task'
        ).all()
        awaiting_dean_review = AuditDocument.objects.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_DEAN
        ).count()

        items = []
        for log in logs:
            doc = log.document
            faculty, department = _doc_faculty_and_dept(doc)
            is_dean = log.actor_role.upper() == 'DEAN'
            if log.action == ApprovalHistoryLog.ACTION_APPROVED:
                decision = 'Final Approved' if is_dean else 'Forwarded to Dean'
            else:
                decision = 'Rejected'

            items.append(
                {
                    'id': log.id,
                    'timestamp': _fmt_dt(log.created_at),
                    'title': doc.task.title if doc.task else doc.file_name,
                    'sub': f'{doc.file_name} · {faculty} ({department})',
                    'reviewer': log.actor_name,
                    'stage': 'Level 2 — Dean'
                    if is_dean
                    else 'Level 1 — Coordinator',
                    'decision': decision,
                    'remarks': log.comment or '—',
                }
            )

        return Response(
            {
                'awaiting_dean_review': awaiting_dean_review,
                'items': items,
            },
            status=status.HTTP_200_OK,
        )


class DeanNotificationListView(APIView):
    """Lists notifications for the Dean and supports marking read or clearing all."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        items = AuditNotification.objects.filter(user=request.user)
        return Response(
            {
                'unread_count': items.filter(is_read=False).count(),
                'results': AuditNotificationSerializer(items, many=True).data,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        notif_id = request.data.get('id')
        if notif_id:
            AuditNotification.objects.filter(user=request.user, id=notif_id).update(is_read=True)
        else:
            AuditNotification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        unread = AuditNotification.objects.filter(user=request.user, is_read=False).count()
        return Response({'unread_count': unread}, status=status.HTTP_200_OK)

    def delete(self, request):
        AuditNotification.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class DeanCoordinatorStatusView(APIView):
    """Coordinator workload, SLA metrics, and NAAC deliverables for Dean oversight."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        _ensure_default_criteria()
        awaiting_dean_review = AuditDocument.objects.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_DEAN
        ).count()

        coordinator_user = User.objects.filter(
            role=User.ROLE_COORDINATOR, is_active=True
        ).first()
        settings_obj = CoordinatorSettings.objects.first()
        coord_name = (
            (coordinator_user.full_name or coordinator_user.login_id)
            if coordinator_user
            else (
                settings_obj.coordinator_name
                if settings_obj
                else 'IQAC Coordinator'
            )
        )
        initials = ''.join(
            part[0].upper()
            for part in coord_name.replace('Prof.', '').replace('Dr.', '').split()
            if part
        )[:2] or 'IC'

        tasks = AuditTask.objects.all()
        docs = AuditDocument.objects.all()

        tasks_allocated = tasks.count()
        level1_completed = docs.exclude(
            approval_status=AuditDocument.APPROVAL_PENDING_COORDINATOR
        ).count()
        pending_first_level = docs.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_COORDINATOR
        ).count()
        overdue_followups = tasks.filter(
            Q(status=AuditTask.STATUS_OVERDUE)
            | (
                Q(due_date__lt=date.today())
                & ~Q(status=AuditTask.STATUS_COMPLETED)
            )
        ).count()

        criteria = NaacCriterion.objects.prefetch_related('sub_criteria').all()
        responsibilities = []
        for crit in criteria:
            crit_tasks = tasks.filter(criterion__icontains=crit.short_label)
            total = crit_tasks.count()
            completed = crit_tasks.filter(status=AuditTask.STATUS_COMPLETED).count()
            in_prog = crit_tasks.filter(status=AuditTask.STATUS_IN_PROGRESS).count()
            pct = round((completed / total) * 100) if total else 0
            latest_due = (
                crit_tasks.order_by('-due_date')
                .values_list('due_date', flat=True)
                .first()
            )
            if total > 0 and completed == total:
                row_status = 'Completed'
            elif in_prog > 0 or completed > 0:
                row_status = 'In Progress'
            else:
                row_status = 'Pending'

            responsibilities.append(
                {
                    'id': crit.id,
                    'title': f'{crit.short_label}: {crit.name}',
                    'subtitle': f'{completed} of {total} tasks fully approved · Weightage {crit.weightage_points} pts',
                    'target_date': latest_due.strftime('%d %b %Y')
                    if latest_due
                    else 'Ongoing Cycle',
                    'progress': pct,
                    'status': row_status,
                }
            )

        return Response(
            {
                'awaiting_dean_review': awaiting_dean_review,
                'coordinator': {
                    'name': coord_name,
                    'initials': initials,
                    'role_label': 'IQAC Audit Coordinator (Level-1 Reviewer)',
                },
                'kpis': {
                    'tasks_allocated': tasks_allocated,
                    'level1_completed': level1_completed,
                    'pending_first_level': pending_first_level,
                    'overdue_followups': overdue_followups,
                    'criteria_count': criteria.count(),
                },
                'responsibilities': responsibilities,
            },
            status=status.HTTP_200_OK,
        )


class DeanCoordinatorFollowUpView(APIView):
    """Sends a priority follow-up notification from the Dean to active Coordinators."""

    permission_classes = [IsDeanOrAdmin]

    def post(self, request):
        note = (request.data.get('note') or '').strip()
        if not note:
            return Response(
                {'detail': 'Follow-up note is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor = request.user.full_name or request.user.login_id
        coordinators = User.objects.filter(role=User.ROLE_COORDINATOR, is_active=True)
        for coord in coordinators:
            AuditNotification.objects.create(
                user=coord,
                title='Priority Follow-Up from Dean',
                description=note,
                sender_label=actor,
                category=AuditNotification.CATEGORY_DEADLINE,
                action_route='/coordinator/approvals',
            )

        coord_names = ', '.join(
            c.full_name or c.login_id for c in coordinators
        ) or 'Coordinator'
        return Response(
            {
                'detail': f'Priority follow-up notification sent to {coord_names}.',
            },
            status=status.HTTP_201_CREATED,
        )


class DeanFacultyStatusView(APIView):
    """Department-wide faculty & staff compliance breakdown for Dean oversight."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        awaiting_dean_review = AuditDocument.objects.filter(
            approval_status=AuditDocument.APPROVAL_PENDING_DEAN
        ).count()

        staff_users = User.objects.filter(
            role=User.ROLE_STAFF, is_active=True
        ).order_by('department', 'full_name')

        items = []
        today = date.today()
        for member in staff_users:
            member_tasks = AuditTask.objects.filter(assigned_to=member)
            assigned = member_tasks.count()
            double_approved = member_tasks.filter(
                status=AuditTask.STATUS_COMPLETED
            ).count()
            under_review = member_tasks.filter(
                status=AuditTask.STATUS_IN_PROGRESS
            ).count()
            overdue_tasks = member_tasks.filter(
                Q(status=AuditTask.STATUS_OVERDUE)
                | (
                    Q(due_date__lt=today)
                    & ~Q(status=AuditTask.STATUS_COMPLETED)
                )
            ).count()
            rejected_docs = AuditDocument.objects.filter(
                uploaded_by=member,
                approval_status=AuditDocument.APPROVAL_REJECTED,
            ).count()
            overdue_rejected = overdue_tasks + rejected_docs
            completion = (
                round((double_approved / assigned) * 100) if assigned else 0
            )
            items.append(
                {
                    'id': member.id,
                    'name': member.full_name or member.login_id,
                    'login_id': member.login_id,
                    'department': member.department or 'General',
                    'assigned': assigned,
                    'double_approved': double_approved,
                    'under_review': under_review,
                    'overdue_rejected': overdue_rejected,
                    'completion': completion,
                }
            )

        return Response(
            {
                'awaiting_dean_review': awaiting_dean_review,
                'items': items,
            },
            status=status.HTTP_200_OK,
        )


class DeanNotificationListView(APIView):
    """Lists notifications for the Dean and supports marking read or clearing all."""

    permission_classes = [IsDeanOrAdmin]

    def get(self, request):
        items = AuditNotification.objects.filter(user=request.user)
        return Response(
            {
                'unread_count': items.filter(is_read=False).count(),
                'results': AuditNotificationSerializer(items, many=True).data,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        notif_id = request.data.get('id')
        if notif_id:
            AuditNotification.objects.filter(user=request.user, id=notif_id).update(is_read=True)
        else:
            AuditNotification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        unread = AuditNotification.objects.filter(user=request.user, is_read=False).count()
        return Response({'unread_count': unread}, status=status.HTTP_200_OK)

    def delete(self, request):
        AuditNotification.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
