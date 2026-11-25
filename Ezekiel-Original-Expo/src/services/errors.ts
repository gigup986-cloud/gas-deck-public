/** Typed errors the UI can branch on without string matching. */

export class NetworkError extends Error {
  constructor(message = 'Network unavailable') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class PaymentStatusUnknownError extends Error {
  constructor(public readonly reference: string) {
    super('Payment status could not be confirmed');
    this.name = 'PaymentStatusUnknownError';
  }
}
