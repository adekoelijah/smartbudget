// A problem with the uploaded file or rows, worded for the person who sent them.
const statementError = (code, message, statusCode = 400) => Object.assign(new Error(message), { code, statusCode });

export default statementError;
