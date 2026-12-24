from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .permissions import IsCoordinatorOrAdmin
from .serializers import (
    ForgotPasswordSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserSerializer,
)

User = get_user_model()


def _token_payload(user):
    refresh = RefreshToken.for_user(user)
    return {
        'user': UserSerializer(user).data,
        'access': str(refresh.access_token),
        'refresh': str(refresh),
    }


class HealthCheckView(APIView):
    """Lightweight health check without DB queries for Render warm-up."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({'status': 'ok'}, status=status.HTTP_200_OK)


class RegisterView(APIView):
    """Creates a new Staff/Faculty or Audit Coordinator account and returns JWT tokens."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(_token_payload(user), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """Authenticates a user with Login ID / email + password + role enforcement."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        return Response(_token_payload(user), status=status.HTTP_200_OK)


class MeView(APIView):
    """Returns or updates the currently authenticated user's profile."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)

    def patch(self, request):
        user = request.user
        allowed_fields = (
            'full_name',
            'email',
            'phone',
            'department',
            'designation',
            'employee_id',
        )
        new_email = (request.data.get('email') or '').strip().lower()
        if new_email and new_email != user.email:
            if User.objects.filter(email=new_email).exclude(pk=user.pk).exists():
                return Response(
                    {'detail': 'A user with this email already exists.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        for field in allowed_fields:
            if field in request.data and request.data[field] is not None:
                setattr(user, field, str(request.data[field]).strip())

        user.save()
        return Response(UserSerializer(user).data, status=status.HTTP_200_OK)

    def put(self, request):
        return self.patch(request)


class ChangePasswordView(APIView):
    """Updates password for the currently authenticated user."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        current_password = request.data.get('current_password', '')
        new_password = request.data.get('new_password', '')
        confirm_password = request.data.get('confirm_password', '')

        if not request.user.check_password(current_password):
            return Response(
                {'detail': 'Current password is incorrect.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(new_password) < 8:
            return Response(
                {'detail': 'New password must be at least 8 characters.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if new_password != confirm_password:
            return Response(
                {'detail': 'New passwords do not match.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(new_password)
        request.user.save(update_fields=['password'])
        return Response({'message': 'Password updated successfully.'}, status=status.HTTP_200_OK)


class ForgotPasswordView(APIView):
    """Accepts a Login ID or email and initiates password recovery."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        identifier = serializer.validated_data['identifier']

        user = User.objects.filter(
            Q(login_id__iexact=identifier) | Q(email__iexact=identifier)
        ).first()

        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            # In production, send via configured email backend; console backend logs locally.
            print(f'[IQAC Password Reset] user={user.login_id} uid={uid} token={token}')

        return Response(
            {
                'message': (
                    'If an account matches that Login ID or email, a recovery link '
                    'has been sent to your registered institutional email.'
                )
            },
            status=status.HTTP_200_OK,
        )


class CoordinatorFacultyListCreateView(APIView):
    """Lists all faculty members with task completion stats or creates a new faculty account."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request):
        faculty_qs = (
            User.objects.filter(role=User.ROLE_STAFF)
            .annotate(
                total_tasks=Count('assigned_tasks'),
                completed_tasks=Count(
                    'assigned_tasks',
                    filter=Q(assigned_tasks__status='COMPLETED'),
                ),
            )
            .order_by('full_name')
        )
        results = []
        for member in faculty_qs:
            item = UserSerializer(member).data
            total = member.total_tasks
            completed = member.completed_tasks
            item['total_tasks'] = total
            item['completed_tasks'] = completed
            item['completion_pct'] = round((completed / total) * 100) if total else 0
            results.append(item)
        return Response(results, status=status.HTTP_200_OK)

    def post(self, request):
        payload = request.data.copy()
        payload['role'] = User.ROLE_STAFF
        serializer = RegisterSerializer(data=payload, context={'allow_staff': True})
        serializer.is_valid(raise_exception=True)
        member = serializer.save(created_by=request.user)
        data = UserSerializer(member).data
        data.update({'total_tasks': 0, 'completed_tasks': 0, 'completion_pct': 0})
        return Response(data, status=status.HTTP_201_CREATED)


class CoordinatorFacultyDetailView(APIView):
    """Retrieves, updates, or deletes a faculty member account."""

    permission_classes = [IsCoordinatorOrAdmin]

    def get(self, request, pk):
        member = get_object_or_404(User, pk=pk, role=User.ROLE_STAFF)
        return Response(UserSerializer(member).data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        member = get_object_or_404(User, pk=pk, role=User.ROLE_STAFF)
        serializer = UserSerializer(member, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        member = get_object_or_404(User, pk=pk, role=User.ROLE_STAFF)
        member.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CoordinatorFacultyResetPasswordView(APIView):
    """Allows an Audit Coordinator to reset a faculty member's password."""

    permission_classes = [IsCoordinatorOrAdmin]

    def post(self, request, pk):
        member = get_object_or_404(User, pk=pk, role=User.ROLE_STAFF)
        new_password = request.data.get('new_password', '')
        if len(new_password) < 8:
            return Response(
                {'detail': 'New password must be at least 8 characters.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        member.set_password(new_password)
        member.save(update_fields=['password'])
        return Response({'message': 'Password reset successfully.'}, status=status.HTTP_200_OK)
