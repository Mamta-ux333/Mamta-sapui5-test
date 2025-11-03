/*global QUnit*/

sap.ui.define([
	"com/parle/raiseincident/controller/IncidentView.controller"
], function (Controller) {
	"use strict";

	QUnit.module("IncidentView Controller");

	QUnit.test("I should test the IncidentView controller", function (assert) {
		var oAppController = new Controller();
		oAppController.onInit();
		assert.ok(oAppController);
	});

});
