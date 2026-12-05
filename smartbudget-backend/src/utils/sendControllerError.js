// Error responses for controllers that do not forward to the central handler.
// Internal error details are logged, never returned to the client.
const sendControllerError = (res, error, fallbackMessage, label) => {
  if (error?.name === "ValidationError") {
    const errors = Object.values(error.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));

    return res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: errors.map((item) => item.message).join(", ") || "Validation failed",
      errors,
    });
  }

  if (error?.name === "CastError") {
    return res.status(400).json({ success: false, code: "INVALID_VALUE", message: `Invalid value for ${error.path}` });
  }

  console.error(label, error);
  return res.status(500).json({ success: false, message: fallbackMessage });
};

export default sendControllerError;
