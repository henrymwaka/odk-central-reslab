'use strict';

function assessGps(observation, policy = {}) {
  const issues = [];

  const latitude = observation?.latitude;
  const longitude = observation?.longitude;
  const accuracy = observation?.accuracy_m;

  if (!Number.isFinite(latitude) ||
      latitude < -90 || latitude > 90)
    issues.push('INVALID_LATITUDE');

  if (!Number.isFinite(longitude) ||
      longitude < -180 || longitude > 180)
    issues.push('INVALID_LONGITUDE');

  if (!Number.isFinite(accuracy) || accuracy < 0)
    issues.push('INVALID_GPS_ACCURACY');

  const threshold = policy.maxAccuracyMeters;
  const mode = policy.mode ?? 'warn';

  if (mode !== 'warn' && mode !== 'reject')
    issues.push('INVALID_ACCURACY_POLICY_MODE');

  if (threshold !== undefined &&
      (!Number.isFinite(threshold) || threshold < 0))
    issues.push('INVALID_ACCURACY_THRESHOLD');

  if (Number.isFinite(threshold) &&
      threshold >= 0 &&
      Number.isFinite(accuracy) &&
      accuracy > threshold)
    issues.push('GPS_ACCURACY_EXCEEDS_POLICY');

  const blocking = issues.filter(code =>
    code !== 'GPS_ACCURACY_EXCEEDS_POLICY' || mode === 'reject'
  );

  return {
    valid: blocking.length === 0,
    issues,
    accuracy_policy: {
      threshold_m: threshold ?? null,
      mode
    },
    coordinates: { latitude, longitude }
  };
}

module.exports = { assessGps };
