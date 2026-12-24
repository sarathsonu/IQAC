from datetime import date

from django.conf import settings
from django.db import models


class AuditTask(models.Model):
    """Represents an IQAC / NAAC Criterion task assigned to a faculty member."""

    STATUS_DRAFT = 'DRAFT'
    STATUS_NOT_STARTED = 'NOT_STARTED'
    STATUS_PENDING = 'PENDING'
    STATUS_IN_PROGRESS = 'IN_PROGRESS'
    STATUS_COMPLETED = 'COMPLETED'
    STATUS_OVERDUE = 'OVERDUE'

    STATUS_CHOICES = [
        (STATUS_DRAFT, 'Draft'),
        (STATUS_NOT_STARTED, 'Not Started'),
        (STATUS_PENDING, 'Pending'),
        (STATUS_IN_PROGRESS, 'In Progress'),
        (STATUS_COMPLETED, 'Completed'),
        (STATUS_OVERDUE, 'Overdue'),
    ]

    PRIORITY_LOW = 'LOW'
    PRIORITY_MEDIUM = 'MEDIUM'
    PRIORITY_HIGH = 'HIGH'
    PRIORITY_URGENT = 'URGENT'

    PRIORITY_CHOICES = [
        (PRIORITY_LOW, 'Low'),
        (PRIORITY_MEDIUM, 'Medium'),
        (PRIORITY_HIGH, 'High'),
        (PRIORITY_URGENT, 'Urgent'),
    ]

    task_code = models.CharField(max_length=24, unique=True)
    title = models.CharField(max_length=255)
    criterion = models.CharField(max_length=120, default='Criterion I')
    sub_criterion = models.CharField(max_length=120, blank=True)
    description = models.TextField(blank=True)
    instructions = models.TextField(blank=True)
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='assigned_tasks',
    )
    assigned_by = models.CharField(max_length=150, default='Prof. Arvind Deshmukh')
    assigned_date = models.DateField(default=date.today)
    department = models.CharField(max_length=120, blank=True)
    due_date = models.DateField()
    priority = models.CharField(
        max_length=16,
        choices=PRIORITY_CHOICES,
        default=PRIORITY_MEDIUM,
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
    )
    required_documents = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['due_date', '-created_at']

    def __str__(self):
        return f'{self.task_code} — {self.title}'


class AuditDocument(models.Model):
    """Metadata for evidence files uploaded to Google Drive and their approval workflow."""

    APPROVAL_PENDING_COORDINATOR = 'PENDING_COORDINATOR'
    APPROVAL_PENDING_DEAN = 'PENDING_DEAN'
    APPROVAL_APPROVED = 'APPROVED'
    APPROVAL_REJECTED = 'REJECTED'

    APPROVAL_CHOICES = [
        (APPROVAL_PENDING_COORDINATOR, 'Pending Coordinator Approval'),
        (APPROVAL_PENDING_DEAN, 'Pending Dean Approval'),
        (APPROVAL_APPROVED, 'Fully Approved'),
        (APPROVAL_REJECTED, 'Rejected / Resubmit'),
    ]

    file_name = models.CharField(max_length=255)
    criterion = models.CharField(max_length=120, default='Criterion I')
    file_format = models.CharField(max_length=16, blank=True)
    file_size_label = models.CharField(max_length=32, blank=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='uploaded_documents',
    )
    task = models.ForeignKey(
        AuditTask,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='documents',
    )
    drive_file_id = models.CharField(max_length=128, blank=True)
    web_view_link = models.URLField(blank=True)
    extracted_metrics = models.JSONField(default=dict, blank=True)
    approval_status = models.CharField(
        max_length=24,
        choices=APPROVAL_CHOICES,
        default=APPROVAL_PENDING_COORDINATOR,
    )
    coordinator_comment = models.TextField(blank=True)
    coordinator_reviewed_by = models.CharField(max_length=150, blank=True)
    coordinator_reviewed_at = models.DateTimeField(null=True, blank=True)
    dean_comment = models.TextField(blank=True)
    dean_reviewed_by = models.CharField(max_length=150, blank=True)
    dean_reviewed_at = models.DateTimeField(null=True, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        return self.file_name


class AuditNotification(models.Model):
    """Portal notifications for Staff and Coordinators."""

    CATEGORY_ASSIGNED = 'ASSIGNED'
    CATEGORY_OVERDUE = 'OVERDUE'
    CATEGORY_DEADLINE = 'DEADLINE'
    CATEGORY_SUCCESS = 'SUCCESS'
    CATEGORY_INFO = 'INFO'

    CATEGORY_CHOICES = [
        (CATEGORY_ASSIGNED, 'Task Assigned'),
        (CATEGORY_OVERDUE, 'Overdue Alert'),
        (CATEGORY_DEADLINE, 'Deadline Approaching'),
        (CATEGORY_SUCCESS, 'Submission Success'),
        (CATEGORY_INFO, 'Instruction'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    sender_label = models.CharField(max_length=120, default='IQAC System Alert')
    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        default=CATEGORY_INFO,
    )
    action_route = models.CharField(max_length=120, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class NaacCriterion(models.Model):
    """Top-level NAAC Accreditation Criterion (CR-I through CR-VII)."""

    code = models.CharField(max_length=16, unique=True)
    short_label = models.CharField(max_length=32)
    name = models.CharField(max_length=255)
    weightage_points = models.PositiveIntegerField(default=100)
    order = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ['order', 'code']

    def __str__(self):
        return f'{self.code} — {self.name}'


class NaacSubCriterion(models.Model):
    """Key Indicator / Sub-Criterion under a NAAC Criterion."""

    STATUS_ON_TRACK = 'On Track'
    STATUS_IN_PROGRESS = 'In Progress'
    STATUS_PENDING = 'Pending'
    STATUS_ATTENTION = 'Attention Needed'

    STATUS_CHOICES = [
        (STATUS_ON_TRACK, 'On Track'),
        (STATUS_IN_PROGRESS, 'In Progress'),
        (STATUS_PENDING, 'Pending'),
        (STATUS_ATTENTION, 'Attention Needed'),
    ]

    criterion = models.ForeignKey(
        NaacCriterion,
        on_delete=models.CASCADE,
        related_name='sub_criteria',
    )
    code = models.CharField(max_length=20)
    title = models.CharField(max_length=255)
    lead_department = models.CharField(max_length=120, blank=True)
    completed_count = models.PositiveIntegerField(default=0)
    target_count = models.PositiveIntegerField(default=10)
    status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
    )

    class Meta:
        ordering = ['code']
        unique_together = [('criterion', 'code')]

    def __str__(self):
        return f'{self.code} — {self.title}'


class CoordinatorSettings(models.Model):
    """Singleton-style configuration for the University IQAC Audit Cycle."""

    university_name = models.CharField(max_length=200, default='Dayananda Sagar University')
    active_naac_cycle = models.CharField(max_length=120, default='NAAC Cycle III (AY 2026–27)')
    coordinator_name = models.CharField(max_length=150, default='Prof. Arvind Deshmukh')
    coordinator_login_id = models.CharField(max_length=50, default='IQAC-ADM-001')
    auto_deadline_reminders = models.BooleanField(default=True)
    escalate_overdue_to_hod = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Coordinator settings'

    def __str__(self):
        return f'{self.university_name} · {self.active_naac_cycle}'


class ApprovalHistoryLog(models.Model):
    """Audit trail of Coordinator and Dean approval/rejection actions."""

    ACTION_APPROVED = 'approved'
    ACTION_REJECTED = 'rejected'

    ACTION_CHOICES = [
        (ACTION_APPROVED, 'Approved'),
        (ACTION_REJECTED, 'Rejected'),
    ]

    document = models.ForeignKey(
        AuditDocument,
        on_delete=models.CASCADE,
        related_name='history_logs',
    )
    actor_name = models.CharField(max_length=150)
    actor_role = models.CharField(max_length=32, default='COORDINATOR')
    action = models.CharField(max_length=16, choices=ACTION_CHOICES)
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.document.file_name} — {self.action} by {self.actor_name}'
