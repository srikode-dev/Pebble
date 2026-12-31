/**
 * An error with a status code that is safe to show to the user.
 * Example: throw httpError(404, "Account not found");
 */
const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

export default httpError;
