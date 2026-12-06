export class DomainError extends Error {
  constructor(message: string, public readonly kind: 'invalid' | 'conflict' = 'invalid') {
    super(message);
  }
}
