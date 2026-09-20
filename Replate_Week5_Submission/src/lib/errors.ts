/**
 * errors.ts — Structured domain error hierarchy for Replate
 *
 * Provides strongly typed domain errors with error codes and user-friendly messages.
 * Prevents string parsing of error messages across UI components.
 */

export type ErrorCode =
  | 'NOT_FOUND'
  | 'UNAUTHORISED'
  | 'VALIDATION_ERROR'
  | 'INVALID_TRANSITION'
  | 'REPOSITORY_ERROR'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;

  constructor(message: string, code: ErrorCode = 'INTERNAL_ERROR', statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Requested resource not found') {
    super(message, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

export class UnauthorisedError extends AppError {
  constructor(message = 'Unauthorised action') {
    super(message, 'UNAUTHORISED', 401);
    this.name = 'UnauthorisedError';
  }
}

export class ValidationError extends AppError {
  public readonly errors?: Record<string, string>;

  constructor(message = 'Validation failed', errors?: Record<string, string>) {
    super(message, 'VALIDATION_ERROR', 400);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export class StateTransitionError extends AppError {
  constructor(message = 'Invalid status transition') {
    super(message, 'INVALID_TRANSITION', 400);
    this.name = 'StateTransitionError';
  }
}
