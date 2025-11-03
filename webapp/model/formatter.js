sap.ui.define([
    "sap/ui/unified/library"], function (unifiedLibrary) {
        "use strict";

        return {

            /**
             * Rounds the number unit value to 2 digits
             * @public
             * @param {string} sValue the number string to be rounded
             * @returns {string} sValue with 2 digits rounded
             */
          
            statusColor: function (reportStatus) {
                switch (reportStatus) {
                    case 'In Progress':
                        return 'Information';
                    case 'Pending':
                        return 'Warning';
                    case 'Completed':
                        return 'Success';
                    case 'Error':
                        return 'Error';
                }
            },

            formatDateTime: function (d) {
                let pattern = this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("DateTimeFormat");
                var dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
                    pattern: pattern
                });
                return dateFormat.format(new Date(d));
            },

           

        };

    });
