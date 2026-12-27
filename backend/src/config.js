const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32 || jwtSecret === "change-this-to-a-long-random-string") {
  throw new Error(
    "JWT_SECRET must be a unique random value with at least 32 characters in the backend .env file."
  );
}

module.exports = {
  JWT_SECRET: jwtSecret,
};
