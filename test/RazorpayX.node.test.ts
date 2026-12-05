import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { RazorpayX } from '../nodes/RazorpayX/RazorpayX.node';
import { RazorpayXApi } from '../credentials/RazorpayXApi.credentials';

function createMockExecuteFunctions(
  params: Record<string, unknown>,
  httpMock: jest.Mock,
): IExecuteFunctions {
  return {
    getInputData: () => [{ json: {} }],
    getNode: () => ({ name: 'RazorpayX', type: 'n8n-nodes-razorpayx.razorpayX' } as never),
    getNodeParameter: (name: string, _index: number, fallback?: unknown) =>
      name in params ? params[name] : fallback,
    continueOnFail: () => false,
    helpers: {
      httpRequestWithAuthentication: httpMock,
      returnJsonArray: (data: IDataObject | IDataObject[]) =>
        (Array.isArray(data) ? data : [data]).map((json) => ({ json })),
      constructExecutionMetaData: (items: Array<{ json: IDataObject }>) => items,
    },
  } as unknown as IExecuteFunctions;
}

describe('n8n-nodes-razorpayx', () => {
  it('defaults credentials to test environment', () => {
    const creds = new RazorpayXApi();
    expect(creds.name).toBe('razorpayXApi');
    const envProp = creds.properties.find((p) => p.name === 'environment');
    expect(envProp?.default).toBe('test');
  });

  it('creates a payout with X-Payout-Idempotency header', async () => {
    const httpMock = jest.fn().mockResolvedValue({
      id: 'pout_mock123',
      status: 'queued',
      amount: 10000,
    });
    const ctx = createMockExecuteFunctions(
      {
        resource: 'payout',
        operation: 'create',
        accountNumber: '2323230000000001',
        fundAccountId: 'fa_mock123',
        amount: 10000,
        currency: 'INR',
        mode: 'IMPS',
        purpose: 'payout',
        idempotencyKey: 'order-123-retry-1',
      },
      httpMock,
    );

    const node = new RazorpayX();
    const [output] = await node.execute.call(ctx);

    expect(httpMock).toHaveBeenCalledWith(
      'razorpayXApi',
      expect.objectContaining({
        method: 'POST',
        url: 'https://api.razorpay.com/v1/payouts',
        headers: { 'X-Payout-Idempotency': 'order-123-retry-1' },
      }),
    );
    expect(output[0].json.status).toBe('queued');
  });

  it('rejects payout creation without idempotency key', async () => {
    const httpMock = jest.fn();
    const ctx = createMockExecuteFunctions(
      {
        resource: 'payout',
        operation: 'create',
        accountNumber: '2323230000000001',
        fundAccountId: 'fa_mock123',
        amount: 10000,
        currency: 'INR',
        mode: 'IMPS',
        purpose: 'payout',
        idempotencyKey: '   ',
      },
      httpMock,
    );

    const node = new RazorpayX();
    await expect(node.execute.call(ctx)).rejects.toThrow('X-Payout-Idempotency');
    expect(httpMock).not.toHaveBeenCalled();
  });

  it('rejects non-integer or non-positive payout amount', async () => {
    const httpMock = jest.fn();
    const ctx = createMockExecuteFunctions(
      {
        resource: 'payout',
        operation: 'create',
        accountNumber: '2323230000000001',
        fundAccountId: 'fa_mock123',
        amount: 10.5,
        currency: 'INR',
        mode: 'IMPS',
        purpose: 'payout',
        idempotencyKey: 'key-1',
      },
      httpMock,
    );

    const node = new RazorpayX();
    await expect(node.execute.call(ctx)).rejects.toThrow('positive integer in paise');
    expect(httpMock).not.toHaveBeenCalled();
  });
});
