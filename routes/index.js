let users = require('./users/index');
let profile = require('./profile/index');
let doctor = require('./docters/index')
let patient = require('./patients/index')
let payment = require('./payments/index')
let analytics = require('./analytics/index')
let paymentsReport = require('./payments/report')

exports.addAPI = function (mount, app, passport, cache) {
  app.use(mount + '/users', users(passport));
  app.use(mount + '/profile', profile(passport));
  app.use(mount + '/patients', patient(passport));
  app.use(mount + '/doctors', doctor(passport));
  app.use(mount + '/payment', payment(passport));
  app.use(mount + '/analytics', analytics(passport));
  app.use(mount + '/payments', paymentsReport(passport));

};
