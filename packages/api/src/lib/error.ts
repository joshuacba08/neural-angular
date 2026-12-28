export type ContractErrorCode =
  | 'invalid_endpoint'
  | 'invalid_path'
  | 'invalid_params'
  | 'invalid_query'
  | 'invalid_body'
  | 'invalid_response'
  | 'async_schema_unsupported';

/** Contains no input data, schema issues or HTTP-specific error policy. */
export class ContractError extends Error {
  constructor(readonly code: ContractErrorCode) {
    super(code);
    this.name = 'ContractError';
  }
}
