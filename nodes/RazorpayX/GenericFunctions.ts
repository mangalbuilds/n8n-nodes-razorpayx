import type {
  IDataObject,
  IExecuteFunctions,
  IHttpRequestMethods,
  IHttpRequestOptions,
  JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

const RAZORPAYX_BASE_URL = 'https://api.razorpay.com/v1';

/**
 * Execute an authenticated request against the RazorpayX API.
 * Never logs credentials, bank account details, or VPA information.
 */
export async function razorpayXApiRequest(
  this: IExecuteFunctions,
  method: IHttpRequestMethods,
  endpoint: string,
  body: IDataObject = {},
  qs: IDataObject = {},
  headers: IDataObject = {},
): Promise<IDataObject> {
  const options: IHttpRequestOptions = {
    method,
    url: `${RAZORPAYX_BASE_URL}/${endpoint}`,
    qs,
    headers,
    timeout: 30000,
    json: true,
  };

  if (method !== 'GET' && Object.keys(body).length > 0) {
    options.body = body;
  }

  try {
    return (await this.helpers.httpRequestWithAuthentication.call(
      this,
      'razorpayXApi',
      options,
    )) as IDataObject;
  } catch (error) {
    throw new NodeApiError(this.getNode(), error as JsonObject);
  }
}

/**
 * Fetch paginated items from RazorpayX list endpoints using count & skip.
 */
export async function razorpayXApiRequestAllItems(
  this: IExecuteFunctions,
  endpoint: string,
  qs: IDataObject = {},
  returnAll = false,
  limit = 20,
): Promise<IDataObject[]> {
  const results: IDataObject[] = [];
  let skip = 0;
  const count = returnAll ? 100 : Math.min(limit, 100);
  let hasMore = true;

  while (hasMore) {
    const response = await razorpayXApiRequest.call(this, 'GET', endpoint, {}, {
      ...qs,
      count,
      skip,
    });

    const items = Array.isArray(response.items) ? (response.items as IDataObject[]) : [];
    results.push(...items);

    if (!returnAll && results.length >= limit) {
      return results.slice(0, limit);
    }

    if (items.length < count) {
      hasMore = false;
    } else {
      skip += items.length;
    }
  }

  return results;
}
