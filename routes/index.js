let users = require('./users/index');
let profile = require('./profile/index');
let income = require('./income/index');
let expense = require('./expense/index');
let investment = require('./investment/index');
let loan = require('./loan/index');
let debt = require('./debt/index');
let financialGoal = require('./financialGoal/index');
let summary = require('./summary/index');
let payment = require('./payment/index');

exports.addAPI = function (mount, app, passport, cache) {
  app.use(mount + '/users', users(passport));
  app.use(mount + '/profile', profile(passport));
  app.use(mount + '/income', income(passport));
  app.use(mount + '/expense', expense(passport));
  app.use(mount + '/investment', investment(passport));
  app.use(mount + '/loan', loan(passport));
  app.use(mount + '/debt', debt(passport));
  app.use(mount + '/financialGoal', financialGoal(passport));
  app.use(mount + '/summary', summary(passport));
  app.use(mount + '/payment', payment(passport));
};
