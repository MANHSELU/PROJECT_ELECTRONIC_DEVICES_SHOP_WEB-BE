package DTO;

public class TodoDTO {
    private long ordersNeedRefund;
    private long webOrdersPending;
    private long ordersWaitingStock;
    private long procurementsOpen;
    private long ordersReady;
    private long assemblyQueue;

    public TodoDTO() {
    }

    public long getWebOrdersPending() {
        return webOrdersPending;
    }

    public void setWebOrdersPending(long webOrdersPending) {
        this.webOrdersPending = webOrdersPending;
    }

    public long getOrdersWaitingStock() {
        return ordersWaitingStock;
    }

    public void setOrdersWaitingStock(long ordersWaitingStock) {
        this.ordersWaitingStock = ordersWaitingStock;
    }

    public long getProcurementsOpen() {
        return procurementsOpen;
    }

    public void setProcurementsOpen(long procurementsOpen) {
        this.procurementsOpen = procurementsOpen;
    }

    public long getOrdersReady() {
        return ordersReady;
    }

    public void setOrdersReady(long ordersReady) {
        this.ordersReady = ordersReady;
    }

    public long getAssemblyQueue() {
        return assemblyQueue;
    }

    public void setAssemblyQueue(long assemblyQueue) {
        this.assemblyQueue = assemblyQueue;
    }

    public long getOrdersNeedRefund() {
        return ordersNeedRefund;
    }

    public void setOrdersNeedRefund(long ordersNeedRefund) {
        this.ordersNeedRefund = ordersNeedRefund;
    }
}
