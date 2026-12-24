from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import ApprovalHistoryLog, AuditDocument, AuditNotification, AuditTask

User = get_user_model()


class DashboardEndpointsTests(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            username='FAC-TEST-01',
            login_id='FAC-TEST-01',
            email='staff@dsu.edu.in',
            full_name='Dr. Test Staff',
            role=User.ROLE_STAFF,
            department='Computer Science',
            password='StrongPassword123!',
        )
        self.coordinator = User.objects.create_user(
            username='IQAC-TEST-01',
            login_id='IQAC-TEST-01',
            email='coord@dsu.edu.in',
            full_name='Prof. Test Coordinator',
            role=User.ROLE_COORDINATOR,
            department='IQAC',
            password='StrongPassword123!',
        )
        AuditTask.objects.create(
            task_code='IQAC-101',
            title='Upload Faculty Profile',
            criterion='Criterion II',
            assigned_to=self.staff,
            department='Computer Science',
            due_date=date.today() + timedelta(days=5),
            status=AuditTask.STATUS_COMPLETED,
        )
        AuditTask.objects.create(
            task_code='IQAC-102',
            title='Submit Research Publications',
            criterion='Criterion III',
            assigned_to=self.staff,
            department='Computer Science',
            due_date=date.today() + timedelta(days=7),
            status=AuditTask.STATUS_PENDING,
        )

    def test_staff_dashboard_returns_kpis(self):
        self.client.force_authenticate(user=self.staff)
        res = self.client.get(reverse('staff-dashboard'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['kpis']['total'], 2)
        self.assertEqual(res.data['kpis']['completed'], 1)
        self.assertEqual(res.data['kpis']['pending'], 1)
        self.assertEqual(res.data['kpis']['completion_pct'], 50)

    def test_coordinator_dashboard_enforces_role_and_returns_summary(self):
        self.client.force_authenticate(user=self.staff)
        forbidden = self.client.get(reverse('coordinator-dashboard'))
        self.assertEqual(forbidden.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.coordinator)
        res = self.client.get(reverse('coordinator-dashboard'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['kpis']['total_tasks'], 2)
        self.assertEqual(res.data['kpis']['total_faculty'], 1)


class DeanPortalEndpointsTests(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            username='FAC-DEAN-01',
            login_id='FAC-DEAN-01',
            email='faculty.dean@dsu.edu.in',
            full_name='Dr. Faculty Member',
            role=User.ROLE_STAFF,
            department='Design',
            password='StrongPassword123!',
        )
        self.coordinator = User.objects.create_user(
            username='IQAC-DEAN-01',
            login_id='IQAC-DEAN-01',
            email='coord.dean@dsu.edu.in',
            full_name='Prof. Coordinator',
            role=User.ROLE_COORDINATOR,
            department='IQAC',
            password='StrongPassword123!',
        )
        self.dean = User.objects.create_user(
            username='DEAN-TEST-01',
            login_id='DEAN-TEST-01',
            email='dean.test@dsu.edu.in',
            full_name='Dr. Test Dean',
            role=User.ROLE_DEAN,
            department='SDDT',
            password='StrongPassword123!',
        )
        self.task = AuditTask.objects.create(
            task_code='IQAC-201',
            title='Design Studio Portfolio Evidence',
            criterion='Criterion II',
            assigned_to=self.staff,
            department='Design',
            due_date=date.today() + timedelta(days=5),
            status=AuditTask.STATUS_IN_PROGRESS,
        )
        self.doc = AuditDocument.objects.create(
            file_name='Studio_Portfolio.pdf',
            criterion='Criterion II',
            file_format='PDF',
            file_size_label='1.4 MB',
            uploaded_by=self.staff,
            task=self.task,
            approval_status=AuditDocument.APPROVAL_PENDING_DEAN,
            coordinator_comment='Verified by coordinator.',
            coordinator_reviewed_by='Prof. Coordinator',
        )

    def test_dean_endpoints_enforce_dean_role(self):
        self.client.force_authenticate(user=self.staff)
        self.assertEqual(
            self.client.get(reverse('dean-dashboard')).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get(reverse('dean-approvals')).status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_dean_dashboard_and_approve_flow(self):
        self.client.force_authenticate(user=self.dean)

        dash = self.client.get(reverse('dean-dashboard'))
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(dash.data['kpis']['awaiting_dean_review'], 1)
        self.assertEqual(len(dash.data['priority_approvals']), 1)

        queue = self.client.get(reverse('dean-approvals'))
        self.assertEqual(queue.status_code, status.HTTP_200_OK)
        self.assertEqual(len(queue.data['pending']), 1)

        decision = self.client.post(
            reverse('dean-approval-decision', kwargs={'pk': self.doc.id}),
            {'decision': 'approve', 'comment': 'Approved for cycle III.'},
            format='json',
        )
        self.assertEqual(decision.status_code, status.HTTP_200_OK)
        self.doc.refresh_from_db()
        self.task.refresh_from_db()
        self.assertEqual(self.doc.approval_status, AuditDocument.APPROVAL_APPROVED)
        self.assertEqual(self.task.status, AuditTask.STATUS_COMPLETED)
        self.assertTrue(
            ApprovalHistoryLog.objects.filter(
                document=self.doc, actor_role='DEAN', action=ApprovalHistoryLog.ACTION_APPROVED
            ).exists()
        )

        approved_res = self.client.get(reverse('dean-approved-documents'))
        self.assertEqual(approved_res.status_code, status.HTTP_200_OK)
        self.assertEqual(approved_res.data['approved_count'], 1)

        history_res = self.client.get(reverse('dean-approval-history'))
        self.assertEqual(history_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(history_res.data['items']), 1)

    def test_dean_reject_and_coordinator_followup_and_faculty_status(self):
        self.client.force_authenticate(user=self.dean)

        reject_res = self.client.post(
            reverse('dean-approval-decision', kwargs={'pk': self.doc.id}),
            {'decision': 'reject', 'comment': 'Missing signature on page 2.'},
            format='json',
        )
        self.assertEqual(reject_res.status_code, status.HTTP_200_OK)
        self.doc.refresh_from_db()
        self.task.refresh_from_db()
        self.assertEqual(self.doc.approval_status, AuditDocument.APPROVAL_REJECTED)
        self.assertEqual(self.task.status, AuditTask.STATUS_PENDING)

        rejected_res = self.client.get(reverse('dean-rejected-documents'))
        self.assertEqual(rejected_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(rejected_res.data['items']), 1)
        self.assertEqual(rejected_res.data['items'][0]['level'], 'DEAN')

        coord_res = self.client.get(reverse('dean-coordinator-status'))
        self.assertEqual(coord_res.status_code, status.HTTP_200_OK)
        self.assertEqual(coord_res.data['kpis']['tasks_allocated'], 1)

        follow_res = self.client.post(
            reverse('dean-coordinator-follow-up'),
            {'note': 'Please expedite Criterion II reviews.'},
            format='json',
        )
        self.assertEqual(follow_res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            AuditNotification.objects.filter(
                user=self.coordinator, title='Priority Follow-Up from Dean'
            ).exists()
        )

        fac_res = self.client.get(reverse('dean-faculty-status'))
        self.assertEqual(fac_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(fac_res.data['items']), 1)
        self.assertEqual(fac_res.data['items'][0]['login_id'], 'FAC-DEAN-01')
