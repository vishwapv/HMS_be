//Initialize libraries
var express = require("express");

module.exports = function (passport) {
  //Router
  var router = express.Router();

  //Load Modules
  var UserController = require("../../modules/user");

  // Validations
  var validateRegisterInput = require("../../validation/register");
  var validateLoginInput = require("../../validation/login");
  // const verifyToken = require("../../middleware/verifyToken"); // your existing one
const authorize = require("../../middleware/authorize");     // new
const { buildClaims, signAccessToken } = require("../../utils/auth");
const keys = require("../../config/keys");



  // @route POST api/users/signup
  // @desc Login user and return JWT token
  // @access Public
  router.post("/signup", (req, res) => {
  console.log("user trying to register the application");
  console.log("user details before registering :", req.body);

  UserController.register(req.body)
    .then((result) => {
      console.log("user registration route", result);
      return res.status(200).json({
        message: "user registration successful ",
        data: result,
      });
    })
    .catch((e) => {
      return res.status(400).json({ e });
    });
});

  // @route POST api/users/login
  // @desc Login user and return JWT token
  // @access Public
  router.post("/login", (req, res) => {
    //Do validations here

    UserController.userLogin(req.body)
      .then((result) => {
        console.log("user login route", result);

        return res.status(200).json({
          message: "user login successful ",
          data: result,
        });
      })
      .catch((e) => {
        return res.status(400).json({ e });
      });
  });

  // @route PUT /users/legal
  // @access Public

  // router.put("/legal", (req, res) => {
  //   //Do validations here

  //   UserController.acceptLegal(req.body)
  //     .then((result) => {
  //       console.log("Accept Legal", result);

  //       return res.status(200).json({
  //         message: "Update Accept Legal successfully",
  //         data: result,
  //       });
  //     })
  //     .catch((e) => {
  //       return res.status(400).json({ e });
  //     });
  // });

  router.delete("/deactivation", (req, res) => {
    console.log("Account deactivate request", req.body);

    UserController.deleteUser(req.body)
      .then((result) => {
        console.log("User Deactivate result", result);

        return res.status(200).json({
          message: "Account deactivation successful",
          data: result,
        });
      })
      .catch((e) => {
        return res.status(400).json({ e });
      });
  });

  router.post("/refresh", (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ error: true, message: "refreshToken is required" });
  }

  jwt.verify(refreshToken, keys.refreshSecretOrKey || keys.secretOrKey, (err, decoded) => {
    if (err || !decoded || decoded.tokenType !== "refresh") {
      return res.status(401).json({ error: true, message: "Invalid refresh token" });
    }

    const uid = decoded.user_id;
    User.findById(uid)
      .then((user) => {
        if (!user) return res.status(400).json({ error: true, message: "User not found" });
        Profile.findOne({ user_id: user._id })
          .then((profile) => {
            const payload = buildClaims(user, profile);
            signAccessToken(payload, (err2, token) => {
              if (err2) return res.status(500).json({ error: true, message: "Token signing failed" });
              return res.status(200).json({
                message: "access token refreshed",
                data: { token, role: payload.role, permissions: payload.permissions },
              });
            });
          })
          .catch((e) => res.status(500).json({ e }));
      })
      .catch((e) => res.status(500).json({ e }));
  });
});

  return router;
};
