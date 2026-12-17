import { Amplify } from 'aws-amplify';

/**
 * Configures AWS Amplify Auth (Cognito) for the React Web client,
 * sharing the exact same Cognito User Pool & App Client as the Android app.
 */
export function configureAmplify() {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: 'eu-north-1_zTmVfNrge',
        userPoolClientId: '22f6gmtbdtkfe8jtpefsp0e6s6',
      },
    },
  });
}
