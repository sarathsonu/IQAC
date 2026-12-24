from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db.models import Q
from rest_framework import serializers

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Public representation of an authenticated user."""

    class Meta:
        model = User
        fields = [
            'id',
            'login_id',
            'employee_id',
            'email',
            'full_name',
            'role',
            'department',
            'designation',
            'phone',
            'is_active',
            'date_joined',
        ]
        read_only_fields = ['id', 'date_joined']


class RegisterSerializer(serializers.ModelSerializer):
    """Validates and creates a new Staff/Faculty or Audit Coordinator account."""

    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = [
            'login_id',
            'employee_id',
            'email',
            'full_name',
            'role',
            'department',
            'designation',
            'phone',
            'is_active',
            'password',
            'confirm_password',
        ]

    def validate_login_id(self, value):
        normalized = value.strip().upper()
        if not normalized:
            raise serializers.ValidationError('Login ID is required.')
        if User.objects.filter(Q(login_id__iexact=normalized) | Q(username__iexact=normalized)).exists():
            raise serializers.ValidationError('A user with this Login ID already exists.')
        return normalized

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate_role(self, value):
        allow_staff = self.context.get('allow_staff', False)
        if value == User.ROLE_STAFF and not allow_staff:
            raise serializers.ValidationError(
                'Staff / Faculty accounts can only be created by an IQAC Coordinator in Faculty Management.'
            )
        allowed = (User.ROLE_STAFF, User.ROLE_COORDINATOR, User.ROLE_DEAN)
        if value not in allowed:
            raise serializers.ValidationError('Role must be STAFF, COORDINATOR, or DEAN.')
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        validate_password(attrs['password'])
        return attrs

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        password = validated_data.pop('password')
        login_id = validated_data['login_id']
        user = User(username=login_id, **validated_data)
        user.set_password(password)
        user.save()
        return user


class LoginSerializer(serializers.Serializer):
    """Authenticates a user by Login ID or email and enforces selected role."""

    identifier = serializers.CharField()
    password = serializers.CharField(write_only=True)
    role = serializers.ChoiceField(
        choices=[User.ROLE_STAFF, User.ROLE_COORDINATOR, User.ROLE_DEAN],
        required=False,
    )

    def validate(self, attrs):
        identifier = attrs.get('identifier', '').strip()
        password = attrs.get('password', '')
        selected_role = attrs.get('role')

        user = User.objects.filter(
            Q(login_id__iexact=identifier)
            | Q(email__iexact=identifier)
            | Q(username__iexact=identifier)
        ).first()

        if not user or not user.check_password(password):
            raise serializers.ValidationError('Invalid Login ID / email or password.')

        if not user.is_active:
            raise serializers.ValidationError('This account is inactive. Contact the IQAC Coordinator.')

        if selected_role:
            if selected_role == User.ROLE_COORDINATOR and user.role not in (User.ROLE_COORDINATOR, User.ROLE_ADMIN):
                raise serializers.ValidationError(
                    'This account is not registered as Audit Coordinator. Please switch role.'
                )
            if selected_role == User.ROLE_DEAN and user.role not in (User.ROLE_DEAN, User.ROLE_ADMIN):
                raise serializers.ValidationError(
                    'This account is not registered as Dean. Please switch role.'
                )
            if selected_role == User.ROLE_STAFF and user.role != User.ROLE_STAFF:
                raise serializers.ValidationError(
                    'This account is not registered as Staff / Faculty. Please switch role.'
                )

        if user.role == User.ROLE_STAFF and user.created_by_id is None:
            raise serializers.ValidationError(
                'Staff access is restricted to accounts created by an IQAC Coordinator in Faculty Management.'
            )

        attrs['user'] = user
        return attrs


class ForgotPasswordSerializer(serializers.Serializer):
    """Validates password recovery request by Login ID or institutional email."""

    identifier = serializers.CharField()

    def validate_identifier(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Please enter your Login ID or registered email.')
        return cleaned
