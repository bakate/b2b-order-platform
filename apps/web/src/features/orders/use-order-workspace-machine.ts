import { useMachine } from "@xstate/react";

import { orderWorkspaceMachine } from "./application/machines/order-workspace.machine";
import { OrderHttpGateway } from "./infrastructure/http/order-http-gateway";

const orderGateway = new OrderHttpGateway();

export function useOrderWorkspaceMachine() {
	return useMachine(orderWorkspaceMachine, {
		input: {
			orderGateway,
		},
	});
}
