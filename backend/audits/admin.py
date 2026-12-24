from django.contrib import admin

from .models import (
    ApprovalHistoryLog,
    AuditDocument,
    AuditNotification,
    AuditTask,
    CoordinatorSettings,
    NaacCriterion,
    NaacSubCriterion,
)

admin.site.register(AuditTask)
admin.site.register(AuditDocument)
admin.site.register(AuditNotification)
admin.site.register(NaacCriterion)
admin.site.register(NaacSubCriterion)
admin.site.register(CoordinatorSettings)
admin.site.register(ApprovalHistoryLog)
