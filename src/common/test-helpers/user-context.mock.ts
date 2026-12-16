import * as userContextFunctions from '../context/user-context.functions';

export interface MockUserContext {
  userId: string;
  role: string;
  email?: string;
}

/**
 * Mock the user context for testing
 * @param context - The user context to mock
 * @returns A function to restore the original functions
 */
export function mockUserContext(context: MockUserContext): () => void {
  jest.spyOn(userContextFunctions, 'getCurrentUserId').mockReturnValue(context.userId);
  jest.spyOn(userContextFunctions, 'getCurrentUserRole').mockReturnValue(context.role);
  if (context.email) {
    jest.spyOn(userContextFunctions, 'getCurrentUserEmail').mockReturnValue(context.email);
  }

  // Return cleanup function
  return () => {
    jest.restoreAllMocks();
  };
}

/**
 * Clear all user context mocks
 */
export function clearUserContextMocks(): void {
  jest.restoreAllMocks();
}