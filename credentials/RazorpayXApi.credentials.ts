import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

/**
 * RazorpayX API credentials using HTTP Basic Authentication (Key ID + Key Secret).
 * Defaults to Test Mode; use Test API keys (`rzp_test_...`) in Test Mode.
 */
export class RazorpayXApi implements ICredentialType {
  name = 'razorpayXApi';
  displayName = 'RazorpayX API';
  documentationUrl = 'https://razorpay.com/docs/api/x/';

  properties: INodeProperties[] = [
    {
      displayName: 'Environment',
      name: 'environment',
      type: 'options',
      options: [
        { name: 'Test (Recommended for Development)', value: 'test' },
        { name: 'Live (Production Money Movement)', value: 'live' },
      ],
      default: 'test',
      description: 'Select whether these credentials are for RazorpayX Test or Live mode.',
    },
    {
      displayName: 'Key ID',
      name: 'keyId',
      type: 'string',
      default: '',
      required: true,
      placeholder: 'rzp_test_xxxxxxxxxxxxxx',
      description: 'Your RazorpayX API Key ID.',
    },
    {
      displayName: 'Key Secret',
      name: 'keySecret',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      description: 'Your RazorpayX API Key Secret.',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      auth: {
        username: '={{$credentials.keyId}}',
        password: '={{$credentials.keySecret}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: 'https://api.razorpay.com/v1',
      url: '/contacts',
      method: 'GET',
      qs: { count: 1 },
    },
  };
}
