package Util;

import Model.WarrantyTicket;

public class WarrantyStatusRules {
    public static boolean canMove(WarrantyTicket.Status from, WarrantyTicket.Status to) {
        if (from == WarrantyTicket.Status.RECEIVED) {
            return to == WarrantyTicket.Status.CHECKING || to == WarrantyTicket.Status.REJECTED;
        }
        if (from == WarrantyTicket.Status.CHECKING) {
            return to == WarrantyTicket.Status.SENT_TO_VENDOR || to == WarrantyTicket.Status.DONE
                    || to == WarrantyTicket.Status.REJECTED;
        }
        if (from == WarrantyTicket.Status.SENT_TO_VENDOR) {
            return to == WarrantyTicket.Status.DONE;
        }
        if (from == WarrantyTicket.Status.DONE) {
            return to == WarrantyTicket.Status.RETURNED;
        }
        if (from == WarrantyTicket.Status.REJECTED) {
            return to == WarrantyTicket.Status.RETURNED;
        }
        return false;
    }

    public static boolean technicianCanMove(WarrantyTicket.Status from, WarrantyTicket.Status to) {
        if (from == WarrantyTicket.Status.RECEIVED) {
            return to == WarrantyTicket.Status.CHECKING;
        }
        if (from == WarrantyTicket.Status.CHECKING) {
            return to == WarrantyTicket.Status.DONE || to == WarrantyTicket.Status.REJECTED;
        }
        return false;
    }
}
