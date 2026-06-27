export const environment = {
  produccion: true,
  HOST: 'https://asistenciacom.ejercito.mil.pe/sirse-back',
  TOKEN_NAME: 'access_token',
  USER_NAME: 'daco_user',
  RETRY: 0,
  recaptcha: {
    siteKey: '6Ld2Sq8qAAAAAO4JQ5qGjavMEw5MlmnkI9MBm9qC',
  },
  allowedDomains: ['asistenciacom.ejercito.mil.pe'],
  disallowedRoutes: ["https://asistenciacom.ejercito.mil.pe/backend-pucara/login/forget"]
};