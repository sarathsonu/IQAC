from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('login_id', 'full_name', 'email', 'role', 'department', 'is_active')
    list_filter = ('role', 'is_active', 'department')
    search_fields = ('login_id', 'full_name', 'email', 'department')
    ordering = ('login_id',)

    fieldsets = BaseUserAdmin.fieldsets + (
        (
            'IQAC Portal Details',
            {'fields': ('login_id', 'full_name', 'role', 'department', 'designation', 'phone')},
        ),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        (
            'IQAC Portal Details',
            {'fields': ('login_id', 'email', 'full_name', 'role', 'department', 'designation')},
        ),
    )
