from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user model supporting Staff/Faculty and Audit Coordinator roles."""

    ROLE_STAFF = 'STAFF'
    ROLE_COORDINATOR = 'COORDINATOR'
    ROLE_DEAN = 'DEAN'
    ROLE_ADMIN = 'ADMIN'

    ROLE_CHOICES = [
        (ROLE_STAFF, 'Staff / Faculty'),
        (ROLE_COORDINATOR, 'Audit Coordinator'),
        (ROLE_DEAN, 'Dean'),
        (ROLE_ADMIN, 'Admin'),
    ]

    login_id = models.CharField(
        max_length=50,
        unique=True,
        help_text='University-issued Login ID (e.g., FAC-PRIYA-042 or IQAC-ADM-001)',
    )
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default=ROLE_STAFF,
    )
    department = models.CharField(max_length=120, blank=True)
    designation = models.CharField(max_length=120, blank=True)
    employee_id = models.CharField(max_length=40, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    created_by = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_staff',
        help_text='Coordinator who created this Staff/Faculty account.',
    )

    REQUIRED_FIELDS = ['email', 'full_name', 'login_id']

    def save(self, *args, **kwargs):
        if self.login_id:
            self.login_id = self.login_id.strip().upper()
            if not self.username:
                self.username = self.login_id
        if self.email:
            self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.login_id} ({self.get_role_display()})'
