sap.ui.define([
  "sap/ui/core/UIComponent",
  "com/parle/raiseincident/model/models",
  "sap/ui/model/json/JSONModel"
], (UIComponent, models, JSONModel) => {
  "use strict";

  return UIComponent.extend("com.parle.raiseincident.Component", {
    metadata: {
      manifest: "json"

    },

    init() {
      // call the base component's init function
      UIComponent.prototype.init.apply(this, arguments);

      // set the device model
      this.setModel(models.createDeviceModel(), "device");

      // enable routing
      this.getUserRoles().then(() => {
        this.getRouter().initialize();
      });
    },
    getUserRoles: function () {
      return new Promise((resolve, reject) => {
        const baseUrl = this.getModel().sServiceUrl;
        const sEntitySet = 'getLoggedInUserInfo()';
        const url = `${baseUrl}${sEntitySet}`;


        fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }

        }).then(response => {
          if (response.ok) {
          }
          return response.json();
        }).then(data => {

          let indexCCO = data.roles.indexOf("CRM_CHIEF_COMPLIANCE_OFFICER");
          let indexEmployee = data.roles.indexOf("CRM_EMPLOYEE");
          let indexEC = data.roles.indexOf("CRM_ETHICS_COMMITTEE");
          let indexECO = data.roles.indexOf("CRM_ETHICS_COMPLIANCE_OFFICER");
          let indexIN = data.roles.indexOf("CRM_INVESTIGATOR");
          let indexTC = data.roles.indexOf("CRM_TRAINING_COORDINATOR");


          if (indexCCO !== -1)
            data.RoleName = data.roles[indexCCO];
          else if (indexEmployee !== -1)
            data.RoleName = data.roles[indexEmployee];
          else if (indexEC !== -1)
            data.RoleName = data.roles[indexEC];
          else if (indexECO !== -1)
            data.RoleName = data.roles[indexECO];
          else if (indexIN !== -1)
            data.RoleName = data.roles[indexIN];
          else if (indexTC !== -1)
            data.RoleName = data.roles[indexTC];

          let oUserRoleModel = new JSONModel(data);
          this.setModel(oUserRoleModel, "UserModel");
          jQuery.sap.storage.put("idAccessToken", data.accessToken);
          resolve();
        }).catch(error => {
          console.log('Error:', error);
          reject(error);
        });
      })
      }
    
  });
});