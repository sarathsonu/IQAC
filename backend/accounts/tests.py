from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AuthEndpointsTests(APITestCase):
    def test_health_check(self):
        response = self.client.get(reverse('health-check'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {'status': 'ok'})

    def test_register_and_login_staff_with_role_enforcement(self):
        register_payload = {
            'login_id': 'FAC-PRIYA-042',
            'email': 'priya.sharma@dsu.edu.in',
            'full_name': 'Dr. Priya Sharma',
            'department': 'Computer Science',
            'role': 'STAFF',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
        }
        res = self.client.post(reverse('auth-register'), register_payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', res.data)
        self.assertEqual(res.data['user']['login_id'], 'FAC-PRIYA-042')

        # Valid staff login
        login_res = self.client.post(
            reverse('auth-login'),
            {
                'identifier': 'FAC-PRIYA-042',
                'password': 'StrongPassword123!',
                'role': 'STAFF',
            },
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        access_token = login_res.data['access']

        # Role mismatch (trying to log in as COORDINATOR with a STAFF account)
        mismatch_res = self.client.post(
            reverse('auth-login'),
            {
                'identifier': 'FAC-PRIYA-042',
                'password': 'StrongPassword123!',
                'role': 'COORDINATOR',
            },
            format='json',
        )
        self.assertEqual(mismatch_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Authenticated /me check
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        me_res = self.client.get(reverse('auth-me'))
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['email'], 'priya.sharma@dsu.edu.in')

    def test_forgot_password_endpoint(self):
        res = self.client.post(
            reverse('auth-forgot-password'),
            {'identifier': 'FAC-PRIYA-042'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('message', res.data)

    def test_coordinator_faculty_crud(self):
        coordinator = User.objects.create_user(
            username='IQAC-COORD-1',
            login_id='IQAC-COORD-1',
            email='coord1@dsu.edu.in',
            full_name='Prof. Coordinator',
            role=User.ROLE_COORDINATOR,
            password='StrongPassword123!',
        )
        self.client.force_authenticate(user=coordinator)

        create_res = self.client.post(
            reverse('coordinator-faculty-list'),
            {
                'login_id': 'FAC-KAVITA-046',
                'employee_id': 'EMP-2026-046',
                'email': 'kavita@dsu.edu.in',
                'full_name': 'Dr. Kavita Deshmukh',
                'department': 'Commerce',
                'designation': 'Assistant Professor',
                'phone': '+91 98200 11223',
                'password': 'StrongPassword123!',
                'confirm_password': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        member_id = create_res.data['id']

        patch_res = self.client.patch(
            reverse('coordinator-faculty-detail', args=[member_id]),
            {'designation': 'Associate Professor'},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['designation'], 'Associate Professor')

        del_res = self.client.delete(
            reverse('coordinator-faculty-detail', args=[member_id])
        )
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)

    def test_dean_register_login_and_dashboard(self):
        reg_res = self.client.post(
            reverse('auth-register'),
            {
                'login_id': 'DEAN-ADM-001',
                'email': 'dean@dsu.edu.in',
                'full_name': 'Dr. Ramesh Kulkarni',
                'department': 'School of Engineering',
                'role': 'DEAN',
                'password': 'StrongPassword123!',
                'confirm_password': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(reg_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reg_res.data['user']['role'], 'DEAN')

        login_res = self.client.post(
            reverse('auth-login'),
            {
                'identifier': 'DEAN-ADM-001',
                'password': 'StrongPassword123!',
                'role': 'DEAN',
            },
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")
        dash_res = self.client.get(reverse('dean-dashboard'))
        self.assertEqual(dash_res.status_code, status.HTTP_200_OK)
        self.assertIn('kpis', dash_res.data)
