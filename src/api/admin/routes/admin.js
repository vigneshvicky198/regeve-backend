export default {
  routes: [
    {
      method: "POST",
      path: "/admin/create",
      handler: "admin.create",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/admin/requestOtp",
      handler: "admin.requestOtp",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/admin/verifyOtp",
      handler: "admin.verifyOtp",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/admin/login",
      handler: "admin.login",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/admin/logout",
      handler: "admin.logout",
      config: { auth: false },
    },
  ],
};