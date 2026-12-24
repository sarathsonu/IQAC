from rest_framework import serializers

from .models import (
    ApprovalHistoryLog,
    AuditDocument,
    AuditNotification,
    AuditTask,
    CoordinatorSettings,
    NaacCriterion,
    NaacSubCriterion,
)


class AuditDocumentSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.CharField(source='uploaded_by.full_name', read_only=True)
    department = serializers.CharField(source='uploaded_by.department', read_only=True, default='')
    task_title = serializers.CharField(source='task.title', read_only=True, default='')
    task_code = serializers.CharField(source='task.task_code', read_only=True, default='')

    class Meta:
        model = AuditDocument
        fields = [
            'id',
            'file_name',
            'criterion',
            'file_format',
            'file_size_label',
            'uploaded_by_name',
            'department',
            'task_title',
            'task_code',
            'drive_file_id',
            'web_view_link',
            'extracted_metrics',
            'approval_status',
            'coordinator_comment',
            'coordinator_reviewed_by',
            'coordinator_reviewed_at',
            'dean_comment',
            'dean_reviewed_by',
            'dean_reviewed_at',
            'uploaded_at',
        ]


class AuditTaskSerializer(serializers.ModelSerializer):
    assigned_to_name = serializers.CharField(source='assigned_to.full_name', read_only=True)
    assigned_to_id = serializers.IntegerField(source='assigned_to.id', read_only=True)
    documents = AuditDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = AuditTask
        fields = [
            'id',
            'task_code',
            'title',
            'criterion',
            'sub_criterion',
            'description',
            'instructions',
            'department',
            'assigned_by',
            'assigned_date',
            'due_date',
            'priority',
            'status',
            'required_documents',
            'assigned_to_id',
            'assigned_to_name',
            'documents',
        ]


class AuditNotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditNotification
        fields = [
            'id',
            'title',
            'description',
            'sender_label',
            'category',
            'action_route',
            'is_read',
            'created_at',
        ]


class NaacSubCriterionSerializer(serializers.ModelSerializer):
    pct = serializers.SerializerMethodField()

    class Meta:
        model = NaacSubCriterion
        fields = [
            'id',
            'code',
            'title',
            'lead_department',
            'completed_count',
            'target_count',
            'status',
            'pct',
        ]

    def get_pct(self, obj):
        return round((obj.completed_count / obj.target_count) * 100) if obj.target_count else 0


class NaacCriterionSerializer(serializers.ModelSerializer):
    sub_criteria = NaacSubCriterionSerializer(many=True, read_only=True)
    key_indicators = serializers.SerializerMethodField()
    completed = serializers.SerializerMethodField()
    total = serializers.SerializerMethodField()
    pct = serializers.SerializerMethodField()

    class Meta:
        model = NaacCriterion
        fields = [
            'id',
            'code',
            'short_label',
            'name',
            'weightage_points',
            'order',
            'key_indicators',
            'completed',
            'total',
            'pct',
            'sub_criteria',
        ]

    def get_key_indicators(self, obj):
        return obj.sub_criteria.count()

    def get_completed(self, obj):
        subs = list(obj.sub_criteria.all())
        if subs:
            return sum(s.completed_count for s in subs)
        return AuditTask.objects.filter(
            criterion__icontains=obj.short_label,
            status=AuditTask.STATUS_COMPLETED,
        ).count()

    def get_total(self, obj):
        subs = list(obj.sub_criteria.all())
        if subs:
            return sum(s.target_count for s in subs)
        return AuditTask.objects.filter(criterion__icontains=obj.short_label).count()

    def get_pct(self, obj):
        total = self.get_total(obj)
        completed = self.get_completed(obj)
        return round((completed / total) * 100) if total else 0


class CoordinatorSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CoordinatorSettings
        fields = [
            'university_name',
            'active_naac_cycle',
            'coordinator_name',
            'coordinator_login_id',
            'auto_deadline_reminders',
            'escalate_overdue_to_hod',
            'updated_at',
        ]


class ApprovalHistoryLogSerializer(serializers.ModelSerializer):
    file_name = serializers.CharField(source='document.file_name', read_only=True)

    class Meta:
        model = ApprovalHistoryLog
        fields = [
            'id',
            'file_name',
            'actor_name',
            'actor_role',
            'action',
            'comment',
            'created_at',
        ]
