import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { razorpayXApiRequest, razorpayXApiRequestAllItems } from './GenericFunctions';

/**
 * Unofficial n8n community node for RazorpayX (Contacts, Fund Accounts, Payouts).
 */
export class RazorpayX implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'RazorpayX',
    name: 'razorpayX',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Interact with RazorpayX Contacts, Fund Accounts, and Payouts (unofficial)',
    defaults: {
      name: 'RazorpayX',
    },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [
      {
        name: 'razorpayXApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Contact', value: 'contact' },
          { name: 'Fund Account', value: 'fundAccount' },
          { name: 'Payout', value: 'payout' },
        ],
        default: 'contact',
      },
      // Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['contact', 'fundAccount', 'payout'] } },
        options: [
          { name: 'Create', value: 'create', action: 'Create a record' },
          { name: 'Get', value: 'get', action: 'Get a record' },
          { name: 'Get Many', value: 'getMany', action: 'Get many records' },
        ],
        default: 'getMany',
      },
      // Get ID
      {
        displayName: 'ID',
        name: 'recordId',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { operation: ['get'] } },
        description: 'RazorpayX ID (e.g. cont_..., fa_..., pout_...)',
      },
      // Pagination
      {
        displayName: 'Return All',
        name: 'returnAll',
        type: 'boolean',
        default: false,
        displayOptions: { show: { operation: ['getMany'] } },
      },
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        typeOptions: { minValue: 1, maxValue: 100 },
        default: 20,
        displayOptions: { show: { operation: ['getMany'], returnAll: [false] } },
      },
      // Contact: Create
      {
        displayName: 'Name',
        name: 'contactName',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['contact'], operation: ['create'] } },
      },
      {
        displayName: 'Type',
        name: 'contactType',
        type: 'options',
        options: [
          { name: 'Vendor', value: 'vendor' },
          { name: 'Customer', value: 'customer' },
          { name: 'Employee', value: 'employee' },
          { name: 'Self', value: 'self' },
        ],
        default: 'vendor',
        displayOptions: { show: { resource: ['contact'], operation: ['create'] } },
      },
      {
        displayName: 'Email',
        name: 'contactEmail',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['contact'], operation: ['create'] } },
      },
      {
        displayName: 'Phone',
        name: 'contactPhone',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['contact'], operation: ['create'] } },
      },
      // Fund Account: Create
      {
        displayName: 'Contact ID',
        name: 'contactId',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['fundAccount'], operation: ['create'] } },
      },
      {
        displayName: 'Account Type',
        name: 'accountType',
        type: 'options',
        options: [
          { name: 'Bank Account', value: 'bank_account' },
          { name: 'VPA (UPI)', value: 'vpa' },
        ],
        default: 'bank_account',
        displayOptions: { show: { resource: ['fundAccount'], operation: ['create'] } },
      },
      {
        displayName: 'Beneficiary Name',
        name: 'beneficiaryName',
        type: 'string',
        required: true,
        default: '',
        displayOptions: {
          show: { resource: ['fundAccount'], operation: ['create'], accountType: ['bank_account'] },
        },
      },
      {
        displayName: 'IFSC Code',
        name: 'ifsc',
        type: 'string',
        required: true,
        default: '',
        displayOptions: {
          show: { resource: ['fundAccount'], operation: ['create'], accountType: ['bank_account'] },
        },
      },
      {
        displayName: 'Account Number',
        name: 'bankAccountNumber',
        type: 'string',
        typeOptions: { password: true },
        required: true,
        default: '',
        displayOptions: {
          show: { resource: ['fundAccount'], operation: ['create'], accountType: ['bank_account'] },
        },
      },
      {
        displayName: 'VPA Address (UPI ID)',
        name: 'vpaAddress',
        type: 'string',
        required: true,
        default: '',
        displayOptions: {
          show: { resource: ['fundAccount'], operation: ['create'], accountType: ['vpa'] },
        },
      },
      // Payout: Create & Get Many
      {
        displayName: 'RazorpayX Account Number',
        name: 'accountNumber',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['payout'], operation: ['create', 'getMany'] } },
        description: 'Your RazorpayX source account number',
      },
      {
        displayName: 'Fund Account ID',
        name: 'fundAccountId',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['payout'], operation: ['create'] } },
      },
      {
        displayName: 'Amount (in Paise)',
        name: 'amount',
        type: 'number',
        typeOptions: { minValue: 100 },
        required: true,
        default: 100,
        displayOptions: { show: { resource: ['payout'], operation: ['create'] } },
        description: 'Positive integer in smallest currency unit (e.g. 10000 = INR 100)',
      },
      {
        displayName: 'Currency',
        name: 'currency',
        type: 'string',
        required: true,
        default: 'INR',
        displayOptions: { show: { resource: ['payout'], operation: ['create'] } },
      },
      {
        displayName: 'Mode',
        name: 'mode',
        type: 'options',
        options: [
          { name: 'IMPS', value: 'IMPS' },
          { name: 'NEFT', value: 'NEFT' },
          { name: 'RTGS', value: 'RTGS' },
          { name: 'UPI', value: 'UPI' },
        ],
        default: 'IMPS',
        displayOptions: { show: { resource: ['payout'], operation: ['create'] } },
      },
      {
        displayName: 'Purpose',
        name: 'purpose',
        type: 'options',
        options: [
          { name: 'Payout', value: 'payout' },
          { name: 'Vendor Bill', value: 'vendor bill' },
          { name: 'Salary', value: 'salary' },
          { name: 'Refund', value: 'refund' },
          { name: 'Cashback', value: 'cashback' },
        ],
        default: 'payout',
        displayOptions: { show: { resource: ['payout'], operation: ['create'] } },
      },
      {
        displayName: 'Idempotency Key (X-Payout-Idempotency)',
        name: 'idempotencyKey',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['payout'], operation: ['create'] } },
        description: 'Stable unique key for this logical payout; reuse on retries to prevent duplicate transfers',
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    const resourceEndpointMap: Record<string, string> = {
      contact: 'contacts',
      fundAccount: 'fund_accounts',
      payout: 'payouts',
    };

    for (let i = 0; i < items.length; i++) {
      try {
        const resource = this.getNodeParameter('resource', i) as string;
        const operation = this.getNodeParameter('operation', i) as string;
        const baseEndpoint = resourceEndpointMap[resource];
        if (!baseEndpoint) {
          throw new NodeOperationError(this.getNode(), `Unsupported resource: ${resource}`, {
            itemIndex: i,
          });
        }

        let responseData: IDataObject | IDataObject[];

        if (operation === 'get') {
          const id = this.getNodeParameter('recordId', i) as string;
          responseData = await razorpayXApiRequest.call(this, 'GET', `${baseEndpoint}/${id}`);
        } else if (operation === 'getMany') {
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 100 : (this.getNodeParameter('limit', i, 20) as number);
          const qs: IDataObject = {};
          if (resource === 'payout') {
            qs.account_number = this.getNodeParameter('accountNumber', i) as string;
          }
          responseData = await razorpayXApiRequestAllItems.call(
            this,
            baseEndpoint,
            qs,
            returnAll,
            limit,
          );
        } else if (operation === 'create' && resource === 'contact') {
          const body: IDataObject = {
            name: this.getNodeParameter('contactName', i) as string,
            type: this.getNodeParameter('contactType', i) as string,
          };
          const email = this.getNodeParameter('contactEmail', i, '') as string;
          const phone = this.getNodeParameter('contactPhone', i, '') as string;
          if (email) body.email = email;
          if (phone) body.contact = phone;
          responseData = await razorpayXApiRequest.call(this, 'POST', 'contacts', body);
        } else if (operation === 'create' && resource === 'fundAccount') {
          const contactId = this.getNodeParameter('contactId', i) as string;
          const accountType = this.getNodeParameter('accountType', i) as string;
          const body: IDataObject = {
            contact_id: contactId,
            account_type: accountType,
          };
          if (accountType === 'bank_account') {
            body.bank_account = {
              name: this.getNodeParameter('beneficiaryName', i) as string,
              ifsc: this.getNodeParameter('ifsc', i) as string,
              account_number: this.getNodeParameter('bankAccountNumber', i) as string,
            };
          } else {
            body.vpa = {
              address: this.getNodeParameter('vpaAddress', i) as string,
            };
          }
          responseData = await razorpayXApiRequest.call(this, 'POST', 'fund_accounts', body);
        } else if (operation === 'create' && resource === 'payout') {
          const idempotencyKey = (this.getNodeParameter('idempotencyKey', i) as string).trim();
          if (!idempotencyKey) {
            throw new NodeOperationError(
              this.getNode(),
              'Idempotency Key (X-Payout-Idempotency) is required to prevent duplicate payouts.',
              { itemIndex: i },
            );
          }

          const amount = this.getNodeParameter('amount', i) as number;
          if (!Number.isInteger(amount) || amount <= 0) {
            throw new NodeOperationError(
              this.getNode(),
              'Amount must be a positive integer in paise (e.g. 10000 for INR 100).',
              { itemIndex: i },
            );
          }

          const currency = (this.getNodeParameter('currency', i) as string).trim().toUpperCase();
          if (!currency) {
            throw new NodeOperationError(this.getNode(), 'Currency is required.', { itemIndex: i });
          }

          const body: IDataObject = {
            account_number: this.getNodeParameter('accountNumber', i) as string,
            fund_account_id: this.getNodeParameter('fundAccountId', i) as string,
            amount,
            currency,
            mode: this.getNodeParameter('mode', i) as string,
            purpose: this.getNodeParameter('purpose', i) as string,
          };

          responseData = await razorpayXApiRequest.call(
            this,
            'POST',
            'payouts',
            body,
            {},
            { 'X-Payout-Idempotency': idempotencyKey },
          );
        } else {
          throw new NodeOperationError(
            this.getNode(),
            `Unsupported operation "${resource}.${operation}"`,
            { itemIndex: i },
          );
        }

        const executionData = this.helpers.constructExecutionMetaData(
          this.helpers.returnJsonArray(responseData),
          { itemData: { item: i } },
        );
        returnData.push(...executionData);
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: { error: (error as Error).message },
            pairedItem: { item: i },
          });
          continue;
        }
        throw error;
      }
    }

    return [returnData];
  }
}
