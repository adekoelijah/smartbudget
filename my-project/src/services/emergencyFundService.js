import api from "./api";

// The server has no emergency fund API yet: say so instead of "not found".
const send = async (request) => {
  try {
    return await request;
  } catch (error) {
    if (error?.response?.status === 404) {
      error.message = "Emergency fund tools are not available yet.";
      error.response.data = { ...error.response.data, message: error.message };
    }
    throw error;
  }
};

const ENDPOINTS = Object.freeze({
  calculate:
    "/savings/emergency-fund/calculate",

  summary:
    "/savings/emergency-fund",

  recommendations:
    "/savings/emergency-fund/recommendations",
});

/**
 * Calculate emergency-fund projection.
 *
 * The API is responsible for validating and calculating
 * the financial result.
 */
export const calculateEmergencyFundRequest =
  async (payload) => {
    const response =
      await send(api.post(ENDPOINTS.calculate, payload));

    return response.data;
  };

/**
 * Get persisted emergency-fund summary.
 */
export const getEmergencyFundRequest =
  async () => {
    const response =
      await send(api.get(ENDPOINTS.summary));

    return response.data;
  };

/**
 * Get emergency-fund recommendations.
 */
export const getEmergencyFundRecommendationsRequest =
  async () => {
    const response =
      await send(api.get(ENDPOINTS.recommendations));

    return response.data;
  };

export default {
  calculateEmergencyFundRequest,
  getEmergencyFundRequest,
  getEmergencyFundRecommendationsRequest,
};