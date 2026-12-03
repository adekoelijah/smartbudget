// import jwt from "jsonwebtoken";

// const generateRefreshToken = (id) => {
//   if (!process.env.JWT_REFRESH_SECRET) {
//     throw new Error(
//       "JWT_REFRESH_SECRET is not configured"
//     );
//   }

//   return jwt.sign(
//     {
//       id,
//       type: "refresh",
//     },
//     process.env.JWT_REFRESH_SECRET,
//     {
//       expiresIn:
//         process.env.JWT_REFRESH_EXPIRE || "30d",
//     }
//   );
// };

// export default generateRefreshToken;



import crypto from "node:crypto";
import jwt from "jsonwebtoken";

const generateRefreshToken = (
  userId,
  sessionId
) => {

  if (!process.env.JWT_REFRESH_SECRET) {
    throw new Error(
      "JWT_REFRESH_SECRET is not configured"
    );
  }

  return jwt.sign(
    {
      id: userId,
      sessionId,
      type: "refresh",
    },
    process.env.JWT_REFRESH_SECRET,
    {
      expiresIn:
        process.env.JWT_REFRESH_EXPIRE || "30d",

      // Two sign-ins in the same second must not produce the same token.
      jwtid: crypto.randomUUID(),
    }
  );

};

export default generateRefreshToken;