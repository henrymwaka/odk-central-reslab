'use strict';

module.exports = {
  ...require('./dictionary'),
  ...require('./identifiers'),
  ...require('./units'),
  ...require('./measurements'),
  ...require('./geospatial'),
  ...require('./provenance'),
  ...require('./validation'),
  ...require('./exports'),
  ...require('./geojson'),
  ...require('./geojson-validation'),
  ...require('./gps-reconciliation'),
  ...require('./odk-xml-evidence'),
  ...require('./odk-accuracy'),
  ...require('./odk-geo-sequence'),
  ...require('./odk-geopoint')
};

Object.assign(module.exports, require('./odk-odata-evidence'));

Object.assign(module.exports, require('./odk-briefcase-evidence'));

Object.assign(module.exports, require('./gps-coordinate-reconciliation'));

Object.assign(module.exports, require('./gps-cross-source-reconciliation'));

Object.assign(module.exports, require('./gps-reconciliation-report'));

Object.assign(module.exports, require('./scientific-quality'));

Object.assign(module.exports, require('./scientific-quality-report'));

Object.assign(module.exports, require('./study-quality'));

Object.assign(module.exports, require('./study-quality-report'));
