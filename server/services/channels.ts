import { Alert, DeliveryType } from "@shared/api";
import { recordDelivery } from "../store";

export interface NotificationChannel {
  type: DeliveryType;
  send: (userId: string, alert: Alert) => Promise<void>;
}

export class InAppChannel implements NotificationChannel {
  type: DeliveryType = "in_app";
  async send(userId: string, alert: Alert): Promise<void> {
    // For MVP, we simply log a delivery record. Client fetches deliveries/alerts to display.
    recordDelivery(userId, alert.id, this.type);
  }
}

export const ChannelRegistry: Record<DeliveryType, NotificationChannel> = {
  in_app: new InAppChannel(),
  email: {
    type: "email",
    async send() {
      // Placeholder for future email integration
      return;
    },
  },
  sms: {
    type: "sms",
    async send() {
      // Placeholder for future SMS integration
      return;
    },
  },
};
