"""One-time helper to generate a Google Drive OAuth2 Refresh Token.

Usage:
1. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env (or pass when prompted).
2. Run: .\venv\Scripts\python.exe get_drive_refresh_token.py
3. Sign in with your dedicated IQAC Portal Gmail account and copy the printed GOOGLE_REFRESH_TOKEN.
"""

import os
from dotenv import load_dotenv
from google_auth_oauthlib.flow import InstalledAppFlow

load_dotenv()

SCOPES = ['https://www.googleapis.com/auth/drive.file']


def main():
    client_id = os.getenv('GOOGLE_CLIENT_ID', '').strip() or input('Enter GOOGLE_CLIENT_ID: ').strip()
    client_secret = (
        os.getenv('GOOGLE_CLIENT_SECRET', '').strip()
        or input('Enter GOOGLE_CLIENT_SECRET: ').strip()
    )

    client_config = {
        'installed': {
            'client_id': client_id,
            'client_secret': client_secret,
            'auth_uri': 'https://accounts.google.com/o/oauth2/auth',
            'token_uri': 'https://oauth2.googleapis.com/token',
            'redirect_uris': ['http://localhost'],
        }
    }

    flow = InstalledAppFlow.from_client_config(client_config, SCOPES)
    creds = flow.run_local_server(port=0, access_type='offline', prompt='consent')
    print('\nCopy this into backend/.env and Render Environment Variables:')
    print(f'GOOGLE_REFRESH_TOKEN={creds.refresh_token}\n')


if __name__ == '__main__':
    main()
