export const environment = {
  produccion: false,
  HOST: 'http://localhost:8080/sirse-back',
  TOKEN_NAME: 'access_token',
  USER_NAME: 'daco_user',
  RETRY: 0,
  recaptcha: {
    siteKey: '6Ld2Sq8qAAAAAO4JQ5qGjavMEw5MlmnkI9MBm9qC',
  },
  allowedDomains: ['localhost:8080'],
  disallowedRoutes: ["http://localhost:8080/sirse-back/login/forget"]
};
