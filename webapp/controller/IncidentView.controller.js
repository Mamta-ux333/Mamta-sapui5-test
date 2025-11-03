sap.ui.define([
    "sap/ui/core/mvc/Controller",
    'sap/ui/model/type/String',
    "../model/formatter",
    "sap/ui/model/json/JSONModel",
    "sap/m/SearchField",
    "sap/ui/table/Column",
    "sap/m/Label",
    "sap/m/Token",
    "sap/m/Text",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/Fragment",
    "sap/ui/Device",
    "sap/m/MessageBox",
    "sap/m/MessageToast"
], (Controller, TypeString, formatter, JSONModel, SearchField, UIColumn, Label, Token, Text, Filter, FilterOperator, Fragment, Device, MessageBox, MessageToast) => {
    "use strict";

    return Controller.extend("com.parle.raiseincident.controller.IncidentView", {
        formatter: formatter,
        onInit() {
            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("RouteIncidentView").attachMatched(this._onRouteMatched, this);
            this._loadFragmentInto("com.parle.raiseincident.view.fragments.PersonalInfo", "idPersonalInfo", "Block");
            this._loadFragmentInto("com.parle.raiseincident.view.fragments.SuspectInfo", "idSuspectInfo", "Block");
            this._loadFragmentInto("com.parle.raiseincident.view.fragments.IncidentDetails", "idIncidentDetails", "Block");
            this._loadFragmentInto("com.parle.raiseincident.view.fragments.Password", "idPasswordInfo", "Block");
            this.resourceBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
        },

        _onRouteMatched: function () {
            var oView = this.getView();
            var oDataModel = {
                isIdentity: 1,
                empName: "",
                designation: "",
                empID: "",
                department: "",
                departmentName: "",
                location: "",
                phoneNumber: "",
                emailID: "",
                isSuspectRelationship: "EMPLOYEE",
                suspectName: "",
                suspectDepartment: "",
                suspectDetails: "",
                otherPersonDetail: "",
                violationType: "",
                incidentType: "",
                incidentReportingChannel: "",
                incidentDate: "",
                isIncidentLocation: "EXTERNAL",
                selectedLocation: "",
                specifyLocation: "",
                incidentDiscription: "",
                supportingIncident: "",
                witness: "",
                password: "",
                confirmPassword: "",
                declaration: false,
                EvidenceDocuments: [],
                AttachDocument: [],
                currentDate: new Date(),
                ExternalSuspectName: "",
                ExternalSuspectDepartment: "",
                OtherIncidentType: "",
                isExternal: false,
                isOthersIncidentType: false,
                isSpecifyLocationSelected: false,
                isPersonalInfoLocation: false,
                isAutoPopulated: true



            }
            var oModel = new JSONModel(oDataModel);
            oView.setModel(oModel, "DataModel")
            var oModelControl = {
                removeUpload: false,
                fileName: "",
                caseId: "",
                ID: ""

            }
            var oControl = new JSONModel(oModelControl);
            oView.setModel(oControl, "ModelControl"),
                this.getOverviewData();
            this.getSuspectNameData();
            this.getDepartmentData();
            this.getLocationData();
            this.byId("Cancel").focus();
        },

        _loadFragmentInto: function (sFragmentName, sTargetId, sAggregation) {
            var oView = this.getView();

            return Fragment.load({
                name: sFragmentName,
                id: oView.getId(),
                controller: this
            }).then(function (oFragment) {
                var oTarget = oView.byId(sTargetId);
                if (oTarget) {
                    oTarget["add" + sAggregation](oFragment); // e.g., addBlock, addItem
                }
            });
        },


        getOverviewData: function () {
            this.getView().setBusy(true);

            const baseUrl = this.getView().getModel().sServiceUrl;
            const url = `${baseUrl}MasterConfigurationProperties?$filter=property eq 'INCIDENT_OVERVIEW' or property eq 'INCIDENT_DECLARATION'`;

            fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            })
                .then(response => response.json())
                .then(data => {
                    this.getView().setBusy(false);

                    // Handle OData V4 standard response structure
                    const results = data.value;
                    if (!results || results.length === 0) {
                        MessageBox.warning("No data found.");
                        return;
                    }
                    let incidentOverview = "";
                    let incidentDeclaration = "";

                    // Loop through the results and assign values
                    results.forEach(item => {
                        if (item.property === "INCIDENT_OVERVIEW") {
                            incidentOverview = item.value;
                        } else if (item.property === "INCIDENT_DECLARATION") {
                            incidentDeclaration = item.value;
                        }
                    });

                    // Create model and assign both properties
                    const oHTMLModel = new sap.ui.model.json.JSONModel({
                        incidentOverview: this.sanitizeHTML(incidentOverview),
                        incidentDeclaration: incidentDeclaration
                    });

                    // Set model to view
                    this.getView().setModel(oHTMLModel, "HTMLModel");
                })
                .catch(error => {
                    this.getView().setBusy(false);
                    console.error("Error fetching overview data:", error);
                    MessageBox.error("Failed to load overview content.");
                });
        },
        sanitizeHTML: function (html) {
            return html
                .replace(/<div[^>]*>/gi, "")         // Remove opening <div> tags
                .replace(/<\/div>/gi, "")            // Remove closing </div> tags
                .replace(/font-family:[^;"]*;?/gi, "") // Remove font styles
                .replace(/&#34;/g, '"');             // Replace HTML escaped quotes
        },


        onAddEvidencePress: function (oEvent) {
            let supportingDocumentsCount = this.getView().getModel("DataModel").getProperty("/AttachDocument").length;
            if (supportingDocumentsCount < 5) {
                var oView = this.getView();
                this.getView().getModel("ModelControl").setProperty("/fileName", "");
                this.getView().getModel("ModelControl").setProperty("/removeUpload", false);
                // Check if dialog already loaded
                if (!this._dDialog) {
                    this._dDialog = Fragment.load({
                        id: oView.getId(),
                        name:
                            "com.parle.raiseincident.view.fragments.EvidenceDoc",
                        controller: this,
                    }).then(function (oDialog) {
                        oView.addDependent(oDialog);
                        return oDialog;
                    });
                }
                this._dDialog.then(function (oDialog) {
                    oDialog.open();
                });
            }
            else {
                MessageToast.show(this.resourceBundle.getText("SupportingDocumentsCountError"))
            }
        },

        onUploadClose: function () {
            if (this._dDialog) {
                this._dDialog.then(function (oDialog) {
                    oDialog.close();
                });
            }
        },

        // validation 
        onLiveChange: function (oEvent) {
            const oInput = oEvent.getSource();
            const sId = oInput.getId();
            let sValue = oInput.getValue().trim();

            if (sId.includes("idPhoneNumber")) {
                // Remove non-digit characters
                sValue = sValue.replace(/\D/g, "");
                oInput.setValue(sValue);

                // Validate 10-digit Indian mobile number (starts with 6-9)
                const mobileRegex = /^[6-9]\d{9}$/;
                if (!mobileRegex.test(sValue)) {
                    oInput.setValueState("Error");
                    oInput.setValueStateText(this.resourceBundle.getText("phoneNumberError"));
                } else {
                    oInput.setValueState("None");
                }

            } else if (sId.includes("idEmailID")) {
                // Simple email pattern
                const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
                if (!emailRegex.test(sValue)) {
                    oInput.setValueState("Error");
                    oInput.setValueStateText(this.resourceBundle.getText("emailIDError"));
                } else {
                    oInput.setValueState("None");
                }
            } else if (sId.includes("idPasswordInput")) {
                const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^_\-+=])[A-Za-z\d!@#$%^_\-+=]{8,14}$/;
                if (!passwordRegex.test(sValue)) {
                    oInput.setValueState("Error");
                    oInput.setValueStateText(this.resourceBundle.getText("passwordError"));
                } else {
                    oInput.setValueState("None");
                }

            } else if (sId.includes("idConfirmPasswordInput")) {
                const sPassword = this.byId("idPasswordInput").getValue();
                if (sValue !== sPassword) {
                    oInput.setValueState("Error");
                    oInput.setValueStateText(this.resourceBundle.getText("mismatchPasswordError"));
                } else {
                    oInput.setValueState("None");
                }
            }
        },

        // Location value help 

        getLocationData: function () {
            let baseUrl = this.getView().getModel("oData").sServiceUrl;
            let functionImport = 'MasterLocations?$expand=stateDetails($select=state)&$select=locationCode,locationName';
            // let parameters = '$select=locationCode,stateDetails/state,locationName'
            let url = `${baseUrl}${functionImport}`
            let that = this
            fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            }).then(response => {
                return response.json()
            }).then(data => {
                let oModel = new sap.ui.model.json.JSONModel(data.value);
                that.getView().setModel(oModel, "LocationList");

            }).catch(error => {
                console.log('Error:', error);
            });

        },

        handleLocationValueHelp: function (oEvent) {

            this._sInputId = oEvent.getSource().getId();
            this._oBasicSearchFieldLocation = new SearchField();
            let locationList = this.getView().getModel("LocationList")

            var oMultiInput = this.byId("multiInput");
            this.multiInput = oMultiInput;
            if (!this.oDialog) {
                this.oDialog = sap.ui.xmlfragment("com.parle.raiseincident.view.fragments.locationValueHelp", this);
            }
            this.loadFragment({
                name: "com.parle.raiseincident.view.fragments.locationValueHelp"
            }).then(function (oDialog) {
                var oFilterBar = oDialog.getFilterBar(), oColumnLocation, oColumnlocationName, oColumnState;
                this._oLHD = oDialog;

                this.getView().addDependent(oDialog);

                // Set key fields for filtering in the Define Conditions Tab
                oDialog.setRangeKeyFields([{
                    label: "Location",
                    key: "location",
                    type: "string",
                    typeInstance: new TypeString({}, {
                        maxLength: 7
                    })
                }]);

                // Set Basic Search for FilterBar
                oFilterBar.setFilterBarExpanded(false);
                oFilterBar.setBasicSearch(this._oBasicSearchFieldLocation);

                // Trigger filter bar search when the basic search is fired
                this._oBasicSearchFieldLocation.attachSearch(function () {
                    oFilterBar.search();
                });

                oDialog.getTableAsync().then(function (oTable) {

                    oTable.setModel(locationList);
                    //  this.getView().setModel(indentModel, "suspectList");
                    // For Desktop and tabled the default table is sap.ui.table.Table
                    if (oTable.bindRows) {
                        // Bind rows to the ODataModel and add columns
                        oTable.bindAggregation("rows", {
                            path: "LocationList>/",
                            events: {
                                dataReceived: function () {
                                    oDialog.update();
                                }
                            }
                        });
                        // oColumnLocation = new UIColumn({ label: new Label({ text: "Location Code" }), template: new Text({ wrapping: false, text: "{LocationList>location}" }) });
                        oColumnlocationName = new UIColumn({ label: new Label({ text: "Location Name" }), template: new Text({ wrapping: false, text: "{LocationList>locationName}" }) });
                        oColumnState = new UIColumn({ label: new Label({ text: "State" }), template: new Text({ wrapping: false, text: "{LocationList>stateDetails/state}" }) });
                        // oTable.addColumn(oColumnLocation);
                        oTable.addColumn(oColumnlocationName);
                        oTable.addColumn(oColumnState);
                    }
                    oDialog.update();
                }.bind(this));

                this.getView().setBusy(false);
                oDialog.open();
            }.bind(this));

        },

        onLocationValueHelpOkPress: function (oEvent) {
            var location = oEvent.getParameter("tokens")[0].getProperty("key");
            var locationName = (oEvent.getParameter("tokens")[0].getProperty("text")).replace(/\s*\(.*?\)/, '').trim();

            if (this.byId(this._sInputId).getId() === this.byId("idPersonalLocation").getId()) {
                this.byId("idPersonalLocation").setValue(locationName);
                this.getView().getModel("DataModel").setProperty("/location", location);
            }
            else if (this.byId(this._sInputId).getId() === this.byId("idSelectLocation1").getId()) {
                this.byId("idSelectLocation1").setValue(locationName);
                this.getView().getModel("DataModel").setProperty("/selectedLocation", location);
            }
            else if (this.byId(this._sInputId).getId() === this.byId("idSelectLocation").getId()) {
                this.byId("idSelectLocation").setValue(locationName);
                this.getView().getModel("DataModel").setProperty("/selectedLocation", location);
            }
            if (location) {
                var locationInput = this.byId(this._sInputId);
                locationInput.setValueState("None");
                locationInput.setValueStateText("");
            }
            this._oLHD.close();
        },

        onLocationValueHelpCancelPress() {
            this._oLHD.close();
        },

        onLocationValueHelpAfterClose() {
            if (this._oLHD) {
                this._oLHD.destroy();
                this._oLHD = null; // clear reference to avoid using destroyed dialog
            }
        },
        onLocationFilterBarSearch: function (oEvent) {
            let query = this._oBasicSearchFieldLocation.getValue();
            let oDialog = this._oLHD;
            var oFilter;
            oFilter = new Filter([
                new Filter("locationCode", FilterOperator.StartsWith, query),
                new Filter("locationName", FilterOperator.StartsWith, query),
                new Filter("stateDetails/state", FilterOperator.StartsWith, query)

            ], false);

            oDialog.getTableAsync().then(function (oTable) {
                // For Desktop and tabled the default table is sap.ui.table.Table
                if (oTable.bindRows) {
                    oTable.getBinding().filter(oFilter);
                }
                oDialog.update();
            }.bind(this));
        },


        // Department value help

        getDepartmentData: function () {
            let baseUrl = this.getView().getModel("oData").sServiceUrl;
            let functionImport = 'MasterDepartments';
            let parameters = '$select=department,description'
            let url = `${baseUrl}${functionImport}?${parameters}`
            let that = this
            fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            }).then(response => {
                return response.json()
            }).then(data => {
                let oModel = new sap.ui.model.json.JSONModel(data.value);
                that.getView().setModel(oModel, "DepartmentList");

            }).catch(error => {
                console.log('Error:', error);
            });

        },

        onDepartmentValueHelp: function (oEvent) {

            this._sInputId = oEvent.getSource().getId();
            this._oBasicSearchField = new SearchField();
            let departmentList = this.getView().getModel("DepartmentList")

            var oMultiInput = this.byId("multiInput");
            this.multiInput = oMultiInput;
            if (!this.oDialog) {
                this.oDialog = sap.ui.xmlfragment("com.parle.raiseincident.view.fragments.Department", this);
            }
            this.loadFragment({
                name: "com.parle.raiseincident.view.fragments.Department"
            }).then(function (oDialog) {
                var oFilterBar = oDialog.getFilterBar(), oColumnDepartment;
                this._oDHD = oDialog;

                this.getView().addDependent(oDialog);

                // Set key fields for filtering in the Define Conditions Tab
                oDialog.setRangeKeyFields([{
                    label: "Department",
                    key: "department",
                    type: "string",
                    typeInstance: new TypeString({}, {
                        maxLength: 25
                    })
                }]);

                // Set Basic Search for FilterBar
                oFilterBar.setFilterBarExpanded(false);
                oFilterBar.setBasicSearch(this._oBasicSearchField);

                // Trigger filter bar search when the basic search is fired
                this._oBasicSearchField.attachSearch(function () {
                    oFilterBar.search();
                });

                oDialog.getTableAsync().then(function (oTable) {

                    oTable.setModel(departmentList);
                    //  this.getView().setModel(indentModel, "suspectList");
                    // For Desktop and tabled the default table is sap.ui.table.Table
                    if (oTable.bindRows) {
                        // Bind rows to the ODataModel and add columns
                        oTable.bindAggregation("rows", {
                            path: "DepartmentList>/",
                            growingThreshold: "10",
                            growing: "true",
                            events: {
                                dataReceived: function () {
                                    oDialog.update();
                                }
                            }
                        });
                        oColumnDepartment = new UIColumn({ label: new Label({ text: "Department Name" }), template: new Text({ wrapping: false, text: "{DepartmentList>description}" }) });
                        oTable.addColumn(oColumnDepartment);
                    }
                    oDialog.update();
                }.bind(this));

                this.getView().setBusy(false);
                oDialog.open();
            }.bind(this));

        },

        onDeptValueHelpOkPress: function (oEvent) {
            var department = oEvent.getParameter("tokens")[0].getProperty("key");
            var departmentName = (oEvent.getParameter("tokens")[0].getProperty("text")).replace(/\s*\(.*?\)/, '').trim();

            if (this.byId(this._sInputId).getId() === this.byId("idSuspectDept").getId()) {
                this.byId("idSuspectDept").setValue(departmentName);
                this.getView().getModel("DataModel").setProperty("/suspectDepartment", department);
            }
            else if (this.byId(this._sInputId).getId() === this.byId("idDepartment").getId()) {
                // this.byId("idDepartment").setValue(departmentName);
                this.getView().getModel("DataModel").setProperty("/departmentName", departmentName);
                this.getView().getModel("DataModel").setProperty("/department", department);
            }
            this._oDHD.close();
        },

        onDeptValueHelpCancelPress() {
            this._oDHD.close();
        },

        onDeptValueHelpAfterClose() {
            if (this._oDHD) {
                this._oDHD.destroy();
                this._oDHD = null; // clear reference to avoid using destroyed dialog
            }
        },
        onDeptFilterBarSearch: function (oEvent) {
            let query = this._oBasicSearchField.getValue();
            let oDialog = this._oDHD;
            var oFilter;
            oFilter = new Filter([
                new Filter("department", FilterOperator.Contains, query)

            ], false);

            oDialog.getTableAsync().then(function (oTable) {
                // For Desktop and tabled the default table is sap.ui.table.Table
                if (oTable.bindRows) {
                    oTable.getBinding().filter(oFilter);
                }
                oDialog.update();
            }.bind(this));
        },

        // Suspect Name valuehelp
        getSuspectNameData: function () {
            var email = this.getView().getModel("UserModel").getData().email;
            let baseUrl = this.getView().getModel("oData").sServiceUrl;
            let functionImport = 'MasterUsers';
            let parameters = '$select=ID,employeeId,email,firstName,fullName,lastName'
            let url = `${baseUrl}${functionImport}?${parameters}`
            let that = this
            fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            }).then(response => {
                return response.json()
            }).then(data => {
                var filteredUsers = data.value.filter(user => user.email !== email);

                // Set filtered list into the model
                var oModel = new sap.ui.model.json.JSONModel(filteredUsers);
                that.getView().setModel(oModel, "suspectList");

            }).catch(error => {
                console.log('Error:', error);
            });

        },

        onSuspectValueHelp: function (oEvent) {

            this._sInputId = oEvent.getSource().getId();
            this._oBasicSearchField = new SearchField();
            let suspectList = this.getView().getModel("suspectList")

            var oMultiInput = this.byId("multiInput");
            this.multiInput = oMultiInput;
            if (!this.oDialog) {
                this.oDialog = sap.ui.xmlfragment("com.parle.raiseincident.view.fragments.SuspectName", this);
            }
            this.loadFragment({
                name: "com.parle.raiseincident.view.fragments.SuspectName"
            }).then(function (oDialog) {
                var oFilterBar = oDialog.getFilterBar(), oColumnEmployee, oColumnName;
                this._oVHD = oDialog;

                this.getView().addDependent(oDialog);

                // Set key fields for filtering in the Define Conditions Tab
                oDialog.setRangeKeyFields([{
                    label: "Employee ID",
                    key: "employeeId",
                    type: "string",
                    typeInstance: new TypeString({}, {
                        maxLength: 7
                    })
                }]);

                // Set Basic Search for FilterBar
                oFilterBar.setFilterBarExpanded(false);
                oFilterBar.setBasicSearch(this._oBasicSearchField);

                // Trigger filter bar search when the basic search is fired
                this._oBasicSearchField.attachSearch(function () {
                    oFilterBar.search();
                });

                oDialog.getTableAsync().then(function (oTable) {

                    oTable.setModel(suspectList);
                    //  this.getView().setModel(indentModel, "suspectList");
                    // For Desktop and tabled the default table is sap.ui.table.Table
                    if (oTable.bindRows) {
                        // Bind rows to the ODataModel and add columns
                        oTable.bindAggregation("rows", {
                            path: "suspectList>/",
                            growingThreshold: "3",
                            growing: "true",
                            events: {
                                dataReceived: function () {
                                    oDialog.update();
                                }
                            }
                        });
                        oColumnEmployee = new UIColumn({ label: new Label({ text: "Employee ID" }), template: new Text({ wrapping: false, text: "{suspectList>employeeId}" }) });

                        oColumnName = new UIColumn({ label: new Label({ text: "Name" }), template: new Text({ wrapping: false, text: "{suspectList>fullName}" }) });

                        oTable.addColumn(oColumnEmployee);
                        oTable.addColumn(oColumnName);

                    }
                    oDialog.update();
                }.bind(this));

                this.getView().setBusy(false);
                oDialog.open();
            }.bind(this));

        },

        onValueHelpOkPress: function (oEvent) {
            var employeeId = oEvent.getParameter("tokens")[0].getProperty("key");
            this.getView().getModel("DataModel").setProperty("/suspectName", employeeId);
            var suspectName = oEvent.getParameter("tokens")[0].getProperty("text").replace(/\s*\(.*?\)/, '').trim();
            this.byId("idSuspectName").setValue(suspectName);
            if (employeeId) {
                var SuspectInput = this.byId(this._sInputId);
                SuspectInput.setValueState("None");
                SuspectInput.setValueStateText("");
            }

            // let aTokens = oEvent.getParameter("tokens");
            // this.multiInput.setTokens(aTokens);

            // let selectedIndent = aTokens[0].getProperty("text")
            // let indentList = this.getView().getModel("suspectList").getData()
            // let year = indentList.find(item => item.INDENT_NO === selectedIndent).GJAHR;
            // this.byId("year").setValue(year);
            this._oVHD.close();
        },

        onValueHelpCancelPress() {
            this._oVHD.close();
        },

        onValueHelpAfterClose() {
            if (this._oVHD) {
                this._oVHD.destroy();
                this._oVHD = null; // clear reference to avoid using destroyed dialog
            }
        },
        onFilterBarSearch: function (oEvent) {
            let query = this._oBasicSearchField.getValue();
            let oDialog = this._oVHD;
            var oFilter;
            oFilter = new Filter([
                new Filter("employeeId", FilterOperator.StartsWith, query),
                new Filter("fullName", FilterOperator.StartsWith, query)

            ], false);

            oDialog.getTableAsync().then(function (oTable) {
                // For Desktop and tabled the default table is sap.ui.table.Table
                if (oTable.bindRows) {
                    oTable.getBinding().filter(oFilter);
                }
                oDialog.update();
            }.bind(this));
        },

        // Download
        onDownloadDoc: function (oEvent) {
            const oContext = oEvent.getSource().getBindingContext("suspectName");
            const oDocument = oContext.getObject();

            const sBase64 = oDocument.base64;
            const sFileName = oDocument.fileName;
            const sMimeType = oDocument.contentType || "application/octet-stream";

            if (!sBase64) {
                MessageBox.error("File content not found.");
                return;
            }

            // Decode base64 to binary
            const byteCharacters = atob(sBase64);
            const byteArrays = [];

            for (let offset = 0; offset < byteCharacters.length; offset += 512) {
                const slice = byteCharacters.slice(offset, offset + 512);
                const byteNumbers = new Array(slice.length);

                for (let i = 0; i < slice.length; i++) {
                    byteNumbers[i] = slice.charCodeAt(i);
                }

                const byteArray = new Uint8Array(byteNumbers);
                byteArrays.push(byteArray);
            }

            const blob = new Blob(byteArrays, { type: sMimeType });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = sFileName;
            document.body.appendChild(a);  // For Firefox compatibility
            a.click();

            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 100);
        },


        // Upload
        onUploadSelectionChange: function (oEvent) {
            var oModelControl = this.getView().getModel("ModelControl");
            var oFileUpload = this.getView().byId("idDocUploader");

            const aAllowedExtensions = [
                "pdf", "jpg", "jpeg", "png", "gif", "bmp", "tiff", "svg",
                "doc", "docx", "xls", "xlsx",
                "ppt", "pptx",
                "mp4", "avi", "mov", "wmv", "mkv", "webm"
            ];

            const oExtensionCategory = {
                pdf: "PDF",
                jpg: "Image", jpeg: "Image", png: "Image", gif: "Image", bmp: "Image", tiff: "Image", svg: "Image",
                doc: "Word", docx: "Word",
                xls: "Excel", xlsx: "Excel",
                ppt: "PPT", pptx: "PPT",
                mp4: "Video", avi: "Video", mov: "Video", wmv: "Video", mkv: "Video", webm: "Video"
            };

            const aFiles = Array.from(oEvent.getParameter("files") || []);
            if (!aFiles.length) {
                MessageToast.show(this.resourceBundle.getText("validText"));
                return;
            }

            let aTempPayloads = [];

            aFiles.forEach((oFile) => {
                let sFileName = oFile.name;
                let sExtension = sFileName.split('.').pop().toLowerCase();
                let iFileSizeMB = oFile.size / (1024 * 1024);

                // Get document category (PDF, Word, etc.)
                const sCategory = oExtensionCategory[sExtension];

                // Check unsupported type
                if (!aAllowedExtensions.includes(sExtension)) {
                    MessageBox.error(
                        `"${sFileName}" has an unsupported file type.\n\n` +
                        `Allowed Document Types:\nPDF, Image, Word, Excel, PPT, Video`
                    );
                    oFileUpload.clear();
                    return;
                }

                // Check size limits
                const isVideo = sCategory === "Video";
                const maxSize = isVideo ? 30 : 2;

                if (iFileSizeMB > maxSize) {
                    MessageBox.error(
                        `"${sFileName}" exceeds the size limit.\n\n` +
                        `Allowed Size:\n${isVideo ? "Up to 30 MB for Video files." : "Up to 2 MB for Document files."}`
                    );
                    oFileUpload.clear();
                    return;
                }

                // If all good, read file
                const reader = new FileReader();
                reader.onload = (event) => {
                    const sBase64 = event.target.result.replace(/^data:.*;base64,/, '');

                    const oPayload = {
                        documentTypeVisible: sCategory,
                        documentType: oFile.type,
                        contentType: oFile.type,
                        fileName: oFile.name,
                        "document@mediaContentType": null,
                        base64: sBase64,
                        openTextId: null,
                        isUploaded: false,
                        documentUploadedAt: new Date().toISOString()
                    };

                    aTempPayloads.push(oPayload);

                    if (aTempPayloads.length === aFiles.length) {
                        oModelControl.setProperty("/TempUploadedPayloads", aTempPayloads);
                        oModelControl.setProperty("/fileName", oFile.name);
                        oModelControl.setProperty("/removeUpload", true);
                        oFileUpload.clear();
                    }
                };

                reader.onerror = () => {
                    MessageBox.error(this.resourceBundle.getText("ErrorMsg"));
                    oFileUpload.clear();
                };

                reader.readAsDataURL(oFile);
            });
        },



        onUploadPress: function () {
            var oModelControl = this.getView().getModel("ModelControl");
            var oDataModel = this.getView().getModel("DataModel");

            let aDocuments = oDataModel.getProperty("/EvidenceDocuments") || [];
            let attachDocuments = oDataModel.getProperty("/AttachDocument") || [];
            let aTempPayloads = oModelControl.getProperty("/TempUploadedPayloads") || [];
            if (!aTempPayloads || aTempPayloads.length === 0) {
                MessageBox.error(this.resourceBundle.getText("noFileSelectedMsg")); // You can customize the message
                return;
            }

            // if (aDocuments.length + aTempPayloads.length > 5) {
            //     MessageBox.warning(this.resourceBundle.getText("MAxMsg"));
            //     oModelControl.setProperty("/fileName", "");
            //     oModelControl.setProperty("/removeUpload", false);
            //     return;
            // }

            aTempPayloads.forEach((oPayload, index) => {
                aDocuments.push(oPayload);

                let newDocNo = attachDocuments.length + 1;
                let newDocument = {
                    DocumentNo: newDocNo,
                    fileName: oPayload.fileName,
                    documentType: oPayload.documentTypeVisible,
                    base64: oPayload.base64
                };

                attachDocuments.push(newDocument);
            });

            oDataModel.setProperty("/EvidenceDocuments", aDocuments);
            oDataModel.setProperty("/AttachDocument", attachDocuments);
            // oDataModel.refresh(true);

            MessageToast.show(this.resourceBundle.getText("successMsg"));

            // Delay dialog close and model cleanup
            setTimeout(() => {
                this.onUploadClose(); // Will close the dialog

                // Clear temporary state after dialog closes
                oModelControl.setProperty("/TempUploadedPayloads", []);
                oModelControl.setProperty("/fileName", "");
                oModelControl.setProperty("/removeUpload", false);
            }, 800);
        },



        onTypeMismatch: function () {
            MessageBox.warning(this.resourceBundle.getText("typeMisMatch"));
        },

        onFileSizeExceed: function () {
            MessageBox.warning(this.resourceBundle.getText("SizeExceed"));
        },
        onRemoveDocPress: function () {
            this.getView().getModel("ModelControl").setProperty("/fileName", "");
            this.getView().getModel("ModelControl").setProperty("/removeUpload", false);
            this.getView().byId("idDocUploader").clear();

        },
        onListDeletePress: function (oEvent) {
            var oDataModel = this.getView().getModel("DataModel");
            var aDocuments = oDataModel.getProperty("/EvidenceDocuments") || [];
            var attachDocuments = oDataModel.getProperty("/AttachDocument") || [];

            // Get index of the selected item
            var oItem = oEvent.getSource().getParent(); // ColumnListItem
            var oContext = oItem.getBindingContext("DataModel");
            var iIndex = parseInt(oContext.getPath().split("/").pop(), 10);

            // Remove from both arrays
            aDocuments.splice(iIndex, 1);
            attachDocuments.splice(iIndex, 1);

            // Reassign DocumentNo in AttachDocument array only
            attachDocuments.forEach(function (doc, idx) {
                doc.DocumentNo = idx + 1;
            });

            // Update the model
            oDataModel.setProperty("/EvidenceDocuments", aDocuments);
            oDataModel.setProperty("/AttachDocument", attachDocuments);
            oDataModel.refresh(true);

            MessageToast.show("Document removed.");
        },


        // Submit 
        getSubmitPopUp: function (oEvent) {
            var oView = this.getView();

            if (!this._submitDialog) {
                this._submitDialog = Fragment.load({
                    id: oView.getId(),
                    name: "com.parle.raiseincident.view.fragments.SubmitDialog",
                    controller: this
                }).then(function (oDialog) {
                    // Prevent dialog from closing on ESC key
                    oDialog.setEscapeHandler(function () {
                        return new Promise(function () {
                            // Do NOT resolve or reject — blocks ESC key from closing
                        });
                    });

                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }

            this._submitDialog.then(function (oDialog) {
                oDialog.open(); // ESC will not close it due to escapeHandler above
            });
        },


        onCloseConfirmationDialog: function () {
            var caseID = this.getView().getModel("ModelControl").getProperty("/caseId");
            var ID = this.getView().getModel("ModelControl").getProperty("/ID");

            this._Navigate({
                target: {
                    semanticObject: "incidentmanagement",
                    action: "manage",
                    params: {
                        "sap-ui-app-id-hint": ["saas_approuter_com.parle.incidentmanagement"]
                    }
                }
            }, "manageIncident/" + ID); // Pass suffix WITHOUT leading slash


            if (this._submitDialog) {
                this._submitDialog.then(function (oDialog) {
                    oDialog.close();
                });
            }
        },

        _Navigate: function (oSemAct, sHashSuffix) {
            if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService) {
                var oCrossAppNav = sap.ushell.Container.getService("CrossApplicationNavigation");

                oCrossAppNav.toExternal({
                    target: {
                        semanticObject: oSemAct.target.semanticObject,
                        action: oSemAct.target.action
                    },
                    params: oSemAct.target.params,
                    // Add suffix to hash to navigate to a specific item (e.g., detail screen)
                    appSpecificRoute: sHashSuffix // This is the key addition
                });
            }
        },

        onSubmitPress() {
            // this.submitFormData();
            let validated = this.onValidationCheck();
            let data = this.getView().getModel("DataModel").getData();
            if (validated) {
                if (!data.declaration) {
                    MessageBox.error(this.resourceBundle.getText("declarationError"));
                    return;
                }
                sap.ui.core.BusyIndicator.show();
                this.submitFormData();
            }
            else return
        },
        //Reset value state
        onTextChange(oEvent) {
            oEvent.getSource().setValueState("None");
            oEvent.getSource().setValueStateText("");

        },

        onValueChange(oEvent) {
            var oSource = oEvent.getSource();
            var sSelectedKey = oEvent.getParameter("selectedItem")?.getKey?.() || oSource.getSelectedKey();

            // Specific logic for the incident type ComboBox
            if (oSource.getId().includes("incidentTypeComboBox")) {
                var oViewModel = this.getView().getModel("DataModel");
                oViewModel.setProperty("/isOthersIncidentType", sSelectedKey === "OTHERS");

            }
            var sSourceId = oSource.getId();
            var sViolationType = this.getView().getModel("DataModel").getProperty("/violationType");
            if (sSourceId.includes("violationType")) {
                // Get the ComboBox for Incident Type
                var oIncidentComboBox = this.byId("incidentTypeComboBox");
                var oBinding = oIncidentComboBox.getBinding("items");
                if (oBinding) {
                    const oFilter = new sap.ui.model.Filter("violationType", sap.ui.model.FilterOperator.EQ, sViolationType);
                    oBinding.filter([oFilter]);
                }
            }
            //Common logic
            if (oEvent.getSource().getSelectedKey() === '')
                oEvent.getSource().setValue('')
            else {
                oEvent.getSource().setValueState("None");
                oEvent.getSource().setValueStateText("");
            }
        },

        onDatesChange(oEvent) {
            let validDate = oEvent.getParameter("valid")
            if (validDate) {
                oEvent.getSource().setValueState("None");
                oEvent.getSource().setValueStateText("");
            } else {
                oEvent.getSource().setValue(undefined);
            }
        },


        onValidationCheck: function () {
            let isValid = true;
            let dataModel = this.getView().getModel("DataModel")
            let data = dataModel.getData();
            var password = data.password || "";
            var confirmPassword = data.confirmPassword || "";
            var passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^_\-+=])[A-Za-z\d!@#$%^_\-+=]{8,14}$/;

            if (data.emailID === undefined || data.emailID === "") {
                isValid = false;

                dataModel.setProperty("/emailIDState", "Error")
                dataModel.setProperty("/emailIDText", this.resourceBundle.getText("emailIDError"))
            } else {
                const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
                if (!emailRegex.test(data.emailID)) {
                    isValid = false;
                    dataModel.setProperty("/emailIDState", "Error");
                    dataModel.setProperty("/emailIDText", this.resourceBundle.getText("emailIDError"));
                } else {
                    dataModel.setProperty("/emailIDState", "None");
                    dataModel.setProperty("/emailIDText", "");
                }
            }

            //  else {
            //     dataModel.setProperty("/suspectNameState", "None")
            //     dataModel.setProperty("/suspectNameText", "")
            // }
            if (data.isIdentity === 0) {
                if (data.location === undefined || data.location === "") {
                    isValid = false;

                    dataModel.setProperty("/locationState", "Error")
                    dataModel.setProperty("/locationText", this.resourceBundle.getText("locationError"))
                }
            }
            else {
                dataModel.setProperty("/locationState", "None")
                dataModel.setProperty("/locationText", "")
            }

            if (data.violationType === undefined || data.violationType === "") {
                isValid = false;

                dataModel.setProperty("/violationTypeState", "Error")
                dataModel.setProperty("/violationTypeText", this.resourceBundle.getText("violationTypeError"))
            }
            if (data.incidentType === undefined || data.incidentType === "") {
                isValid = false;

                dataModel.setProperty("/incidentTypeState", "Error")
                dataModel.setProperty("/incidentTypeText", this.resourceBundle.getText("incidentTypeError"))
            }
            if (data.incidentReportingChannel === undefined || data.incidentReportingChannel === "") {
                isValid = false;

                dataModel.setProperty("/incidentReportingChannelState", "Error")
                dataModel.setProperty("/incidentReportingChannelText", this.resourceBundle.getText("incidentReportingChannelError"))
            }

            if (data.incidentDate === undefined || data.incidentDate === "") {
                isValid = false;

                dataModel.setProperty("/incidentDateState", "Error")
                dataModel.setProperty("/incidentDateText", this.resourceBundle.getText("incidentDateError"))
            }
            if (data.selectedLocation === undefined || data.selectedLocation === "") {
                isValid = false;

                dataModel.setProperty("/selectedLocationState", "Error")
                dataModel.setProperty("/selectedLocationText", this.resourceBundle.getText("selectedLocationError"))
            }
            if (!confirmPassword) {
                isValid = false;
                dataModel.setProperty("/confirmPasswordState", "Error");
                dataModel.setProperty("/confirmPasswordText", this.resourceBundle.getText("confirmPasswordError"));
            } else if (password !== confirmPassword) {
                isValid = false;
                dataModel.setProperty("/confirmPasswordState", "Error");
                dataModel.setProperty("/confirmPasswordText", this.resourceBundle.getText("mismatchPasswordError"));
            } else {
                dataModel.setProperty("/confirmPasswordState", "None");
                dataModel.setProperty("/confirmPasswordText", "");
            }
            if (!password) {
                isValid = false;
                dataModel.setProperty("/passwordState", "Error");
                dataModel.setProperty("/passwordText", this.resourceBundle.getText("passwordError"));
            } else if (!passwordRegex.test(password)) {
                isValid = false;
                dataModel.setProperty("/passwordState", "Error");
                dataModel.setProperty("/passwordText", this.resourceBundle.getText("passwordError"));
            } else {
                dataModel.setProperty("/passwordState", "None");
                dataModel.setProperty("/passwordText", "");
            }

            if (data.suspectDetails && data.suspectDetails.length > 500) {
                isValid = false;

                dataModel.setProperty("/suspectDetailsState", "Error")
                dataModel.setProperty("/suspectDetailsText", this.resourceBundle.getText("suspectDetailsError"))
            }
            else {
                dataModel.setProperty("/suspectDetailsState", "None");
                dataModel.setProperty("/suspectDetailsText", "");

            }
            if (data.otherPersonDetail && data.otherPersonDetail.length > 500) {
                isValid = false;

                dataModel.setProperty("/otherPersonDetailState", "Error")
                dataModel.setProperty("/otherPersonDetailText", this.resourceBundle.getText("otherPersonDetailError"))
            }
            else {
                dataModel.setProperty("/otherPersonDetailState", "None")
                dataModel.setProperty("/otherPersonDetailText", "")
            }
            if (data.incidentDiscription === "" || data.incidentDiscription.length > 500) {
                isValid = false;

                dataModel.setProperty("/incidentDiscriptionState", "Error")
                dataModel.setProperty("/incidentDiscriptionText", this.resourceBundle.getText("incidentDiscriptionError"))
            }
            if (data.supportingIncident && data.supportingIncident.length > 500) {
                isValid = false;

                dataModel.setProperty("/supportingIncidentState", "Error")
                dataModel.setProperty("/supportingIncidentText", this.resourceBundle.getText("supportingIncidentError"))
            }
            else {
                dataModel.setProperty("/supportingIncidentState", "None")
                dataModel.setProperty("/supportingIncidentText", "")
            }
            if (data.witness && data.witness.length > 500) {
                isValid = false;

                dataModel.setProperty("/witnessState", "Error")
                dataModel.setProperty("/witnessStateText", this.resourceBundle.getText("WitnessesError"))
            } else {
                dataModel.setProperty("/witnessState", "None")
                dataModel.setProperty("/witnessStateText", "")
            }
            if (data.password !== data.confirmPassword) {
                isValid = false;

                dataModel.setProperty("/confirmPasswordState", "Error")
                dataModel.setProperty("/confirmPasswordText", this.resourceBundle.getText("mismatchPasswordError"))
            }
            if (data.isIncidentLocation === "OUT_ORG") {
                if (!data.specifyLocation || data.specifyLocation.trim() === "") {
                    isValid = false;

                    dataModel.setProperty("/specifyLocationState", "Error");
                    dataModel.setProperty("/specifyLocationText", this.resourceBundle.getText("specifyLocationError"));
                }
            }
            if (data.isSuspectRelationship === "EXTERNAL") {
                if (data.ExternalSuspectName === undefined || data.ExternalSuspectName === "") {
                    isValid = false;

                    dataModel.setProperty("/suspectNameExternalState", "Error")
                    dataModel.setProperty("/suspectNameExternalText", this.resourceBundle.getText("suspectNameError"))
                }
            }
            else {
                if (data.suspectName === undefined || data.suspectName === "") {
                    isValid = false;

                    dataModel.setProperty("/suspectNameState", "Error")
                    dataModel.setProperty("/suspectNameText", this.resourceBundle.getText("suspectNameError"))
                }
            }
            if (data.incidentType === "OTHERS") {
                if (data.OtherIncidentType === undefined || data.OtherIncidentType === "") {
                    isValid = false;

                    dataModel.setProperty("/otherIncidentTypeState", "Error")
                    dataModel.setProperty("/otherIncidentTypeText", this.resourceBundle.getText("otherIncidentTypeError"))
                }
            }

            dataModel.refresh();

            return isValid


        },

        formatDateToYYYYMMDD: function (sDate) {
            if (!sDate) return "";

            const oDate = new Date(sDate);
            const year = oDate.getFullYear();
            const month = String(oDate.getMonth() + 1).padStart(2, "0");
            const day = String(oDate.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        },

        submitFormData() {
            let oModel = this.getView().getModel("ModelControl")
            let data = this.getView().getModel("DataModel").getData();
            // data.EvidenceDocuments.forEach(doc => {
            //     delete doc.documentTypeVisible;
            // });
            var rawDate = data.incidentDate;

            // Format the date using the formatter
            var formattedDate = this.formatDateToYYYYMMDD(rawDate);
            //  return new Promise((resolve, reject) => {
            const baseUrl = this.getView().getModel().sServiceUrl;
            const functionImport = 'Incidents';
            const url = `${baseUrl}${functionImport}`;

            let payload = {
                "password": data.password,
                "workflowInstanceId": null,
                "isAnonymous": data.isIdentity ? false : true,
                "employeeId": data.empID,
                "designation": data.designation,
                "name": data.empName,
                "department": data.department,
                "location": data.location,
                "phoneNo": data.phoneNumber,
                "emailId": data.emailID,
                "suspectRelationshipType": data.isSuspectRelationship,
                "suspectEmployeeId": data.suspectName || null,
                "suspectDepartment": data.suspectDepartment || null,
                "suspectDetails": data.suspectDetails,
                "otherPersonsInvolved": data.otherPersonDetail,
                "violationType": data.violationType,
                "incidentType": data.incidentType,
                "incidentReportingChannel": data.incidentReportingChannel,
                "incidentDate": formattedDate,
                "incidentLocationType": data.isIncidentLocation,
                "incidentLocation": data.selectedLocation,
                "specificIncidentLocation": data.specifyLocation,
                "incidentDescription": data.incidentDiscription,
                "supportingInstances": data.supportingIncident,
                "witnesses": data.witness,
                "declaration": data.declaration,
                "evidenceDocuments": data.EvidenceDocuments,
                "stage": "ASSIGNMENT",
                "status": "OPEN",
                "externalSuspectName": data.ExternalSuspectName || null,
                "externalSuspectDepartment": data.ExternalSuspectDepartment || null,
                "otherIncidentType": data.OtherIncidentType || null

            }

            fetch(url, {
                method: 'POST',
                body: JSON.stringify(payload),
                headers: {
                    'Content-type': 'application/json; charset=UTF-8',
                }
            })
                .then(response => {

                    if (response.status === 201) {
                        MessageToast.show(this.resourceBundle.getText("SuccessMessage"));
                    }
                    sap.ui.core.BusyIndicator.hide();
                    return response.json()
                }).then(data => {
                    if (data && data.caseId) {
                        // Pass the caseId to getSubmitPopUp
                        oModel.setProperty("/caseId", data.caseId);
                        oModel.setProperty("/ID", data.ID);
                        this.getSubmitPopUp();
                    }
                    //  else {
                    //     MessageBox.error("Case ID is missing in the response.");
                    // }

                    if (data.error) {
                        MessageBox.error(data.error.code + ": " + data.error.message);
                    }
                }).catch(error => {
                    //    reject(error);
                    console.log(error);
                    sap.ui.core.BusyIndicator.hide();
                });

        },

        onSuspectRelationshipSelect: function (oEvent) {
            const oRadioButtonGroup = oEvent.getSource();
            const iSelectedIndex = oRadioButtonGroup.getSelectedIndex();
            const oSelectedBtn = oRadioButtonGroup.getButtons()[iSelectedIndex];

            if (oSelectedBtn) {
                const sSelectedType = oSelectedBtn.getCustomData().find(cd => cd.getKey() === "type").getValue();

                const oModel = this.getView().getModel("DataModel");

                // Store the selected type
                oModel.setProperty("/isSuspectRelationship", sSelectedType);

                // Set visibility flag: true if EXTERNAL, false otherwise
                const bIsExternal = sSelectedType === "EXTERNAL";
                oModel.setProperty("/isExternal", bIsExternal);
                if (bIsExternal) {
                    // Clear Employee value help fields when switching to EXTERNAL
                    oModel.setProperty("/suspectName", "");
                    oModel.setProperty("/suspectDepartment", "");
                } else {
                    // Clear External plain input fields when switching to EMPLOYEE
                    oModel.setProperty("/ExternalSuspectName", "");
                    oModel.setProperty("/ExternalSuspectDepartment", "");
                }
            }
        },

        onLocationSelect: function (oEvent) {

            var oSource = oEvent.getSource();
            var oSelectedIndex = oEvent.getParameter("selectedIndex");

            // Get the selected RadioButton
            var oSelectedButton = oSource.getButtons()[oSelectedIndex];
            var sSelectedText = oSelectedButton.getText();

            var oModel = this.getView().getModel("DataModel");

            // Set property based on selected text
            if (sSelectedText === "Out of Organization") {
                oModel.setProperty("/isSpecifyLocationSelected", true);
            } else {
                oModel.setProperty("/isSpecifyLocationSelected", false);
            }

            const oGroup = oEvent.getSource();
            const iSelectedIndex = oGroup.getSelectedIndex();
            const aSelectedButton = oGroup.getButtons()[iSelectedIndex];

            if (oSelectedButton) {
                const sType = aSelectedButton.getCustomData().find(cd => cd.getKey() === "type").getValue();

                // Save selected type to model
                this.getView().getModel("DataModel").setProperty("/isIncidentLocation", sType);
            }
        },
        onCancelPress: function () {
            // var sBaseUrl = window.location.origin;
            // var sTargetUrl = sBaseUrl + "/site#workzone-home&/home";
            // console.log("Redirecting to:", sTargetUrl);
            // window.top.location.replace(sTargetUrl);

            //for UAT
            var sFullUrl = "https://btp-qua-parle.launchpad.cfapps.ap11.hana.ondemand.com/site?siteId=1b00bc52-b9fd-4833-91aa-3677b2e6b70e&sap_idp=httpssts.windows.netcea3bd20-a80e-44#Shell-home";
            //window.open(sFullUrl, "_self");
            window.top.location.replace(sFullUrl);

        },
        // onIdentitySelect: function (oEvent) {
        //     var oSelectedIndex = oEvent.getSource().getSelectedIndex();
        //     var oModel = this.getView().getModel("DataModel");

        //     // Assuming index 0 = Yes, index 1 = No
        //     var bIsPersonalInfoLocation = (oSelectedIndex === 0);

        //     oModel.setProperty("/isPersonalInfoLocation", bIsPersonalInfoLocation);
        // },

        onIdentitySelect: function (oEvent) {
            var oView = this.getView();
            var oUserModel = oView.getModel("UserModel");
            var oDataModel = oView.getModel("DataModel");
            var oSelectedIndex = oEvent.getSource().getSelectedIndex();
            var bIsPersonalInfoLocation = (oSelectedIndex === 0);

            oDataModel.setProperty("/isPersonalInfoLocation", bIsPersonalInfoLocation);

            if (oSelectedIndex === 0) { // "Yes" selected
                var oUserData = oUserModel.getData();
                oDataModel.setProperty("/empID", oUserData.employeeId);
                oDataModel.setProperty("/empName", oUserData.fullName);
                oDataModel.setProperty("/designation", oUserData.designation[0].description);
                oDataModel.setProperty("/department", oUserData.department[0].department);
                oDataModel.setProperty("/departmentName", oUserData.department[0].description);
                //  this.byId("idDepartment").setValue(oUserData.department[0].description);
                oDataModel.setProperty("/isAutoPopulated", false);
            } else if (oSelectedIndex === 1) { // "No" selected
                // Optional: Clear fields
                oDataModel.setProperty("/empID", "");
                oDataModel.setProperty("/empName", "");
                oDataModel.setProperty("/department", "");
                oDataModel.setProperty("/designation", "");
                oDataModel.setProperty("/isAutoPopulated", true);
                // this.byId("idDepartment").setValue("");
                oDataModel.setProperty("/departmentName", "");
            }
        },
        onActiveInfoPress: function (oEvent) {
            var oButton = oEvent.getSource(),
                oView = this.getView();
            var sId = oButton.getId();
            var sIconId = sId.split("--").pop();
            var sDescription = "";
            switch (sIconId) {
                case "idSuspectDetailsIcon":
                    sDescription = this.resourceBundle.getText("SuspectDetailsIconText");
                    break;
                case "idOtherPersonIcon":
                    sDescription = this.resourceBundle.getText("OtherPersonIconText");
                    break;
                case "idWitnessIcon":
                case "idWitness1Icon":
                case "idWitness2Icon":
                    sDescription = this.resourceBundle.getText("WitnessIconText");
                    break;
                case "SupportingInstanceIcon2":
                case "SupportingInstanceIcon1":
                case "SupportingInstanceIcon":
                    sDescription = this.resourceBundle.getText("SupportingInstanceIconText");
                    break;
                case "IncidentDisptionIcon2":
                case "IncidentDisptionIcon1":
                case "IncidentDisptionIcon":
                    sDescription = this.resourceBundle.getText("IncidentDisptionIconText");
                    break;
                default:
                    sDescription = this.resourceBundle.getText("NoDataText");
            }

            // Set the model
            var oPopoverModel = new sap.ui.model.json.JSONModel({
                Description: sDescription
            });
            this.getView().setModel(oPopoverModel, "PopoverModel");

            // create popover
            if (!this._aPopover) {
                this._aPopover = Fragment.load({
                    id: oView.getId(),
                    name: "com.parle.raiseincident.view.fragments.Popover",
                    controller: this
                }).then(function (oPopover) {
                    oView.addDependent(oPopover);
                    return oPopover;
                });
            }
            this._aPopover.then(function (oPopover) {
                oPopover.openBy(oButton);
            });
        },



    });
});