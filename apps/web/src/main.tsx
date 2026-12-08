import {
	Badge,
	Button,
	Card,
	Container,
	createTheme,
	Grid,
	Group,
	Loader,
	type MantineColorsTuple,
	MantineProvider,
	NumberInput,
	Paper,
	PasswordInput,
	Stack,
	Table,
	Tabs,
	Text,
	TextInput,
	Title,
} from "@workspace/ui/core";
import "@workspace/ui/styles.css";
import { StrictMode, type SubmitEvent, useState } from "react";
import { createRoot } from "react-dom/client";

import { useOrderWorkspaceMachine } from "./features/orders/use-order-workspace-machine";

const customColor: MantineColorsTuple = [
	"#f6eeff",
	"#e7d9f7",
	"#cab1ea",
	"#ad86dd",
	"#9462d2",
	"#854bcb",
	"#7d3fc9",
	"#6b31b2",
	"#5f2ba0",
	"#52238d",
];
const theme = createTheme({
	colors: {
		customColor,
	},
	primaryColor: "customColor",
	defaultRadius: "md",
	cursorType: "pointer",
});

function formatMoney({
	amountCents,
	currency,
}: {
	readonly amountCents: number;
	readonly currency: string;
}) {
	return new Intl.NumberFormat("fr-FR", {
		style: "currency",
		currency,
	}).format(amountCents / 100);
}

function App() {
	const [snapshot, send] = useOrderWorkspaceMachine();
	const [companyName, setCompanyName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const context = snapshot.context;
	const isLoading = snapshot.hasTag("loading");
	const isSubmitting = snapshot.hasTag("submitting");
	const isAuthenticated = context.customer !== null;
	const quantityByProductId = new Map(
		context.cartLines.map((line) => [line.productId, line.quantity]),
	);
	const cartTotalCents = context.products.reduce(
		(total, product) =>
			total +
			product.unitPriceCents * (quantityByProductId.get(product.id) ?? 0),
		0,
	);
	const cartCurrency = context.products[0]?.currency ?? "EUR";

	function submitSignUp(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		send({ type: "AUTH.SIGN_UP", companyName, email, password });
	}

	function submitSignIn(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		send({ type: "AUTH.SIGN_IN", email, password });
	}

	return (
		<MantineProvider theme={theme}>
			<Container py="xl" size="lg">
				<Stack gap="lg">
					<Group justify="space-between">
						<div>
							<Badge variant="light">B2B ordering</Badge>
							<Title order={1}>Order platform</Title>
						</div>
						{context.customer !== null ? (
							<Text c="dimmed">{context.customer.companyName}</Text>
						) : null}
					</Group>

					{context.errorMessage !== null ? (
						<Paper bg="red.0" p="md" withBorder>
							<Text c="red.8">{context.errorMessage}</Text>
						</Paper>
					) : null}

					{context.noticeMessage !== null ? (
						<Paper bg="green.0" p="md" withBorder>
							<Text c="green.8">{context.noticeMessage}</Text>
						</Paper>
					) : null}

					{snapshot.matches("checkingSession") ? (
						<Loader mx="auto" />
					) : isAuthenticated ? (
						<Grid align="flex-start">
							<Grid.Col span={{ base: 12, md: 7 }}>
								<Card withBorder>
									<Stack gap="md">
										<Group justify="space-between">
											<Title order={2}>Catalog</Title>
											<Button
												loading={isLoading}
												onClick={() => send({ type: "ORDERS.RELOAD" })}
												variant="light"
											>
												Refresh
											</Button>
										</Group>

										<Table>
											<Table.Thead>
												<Table.Tr>
													<Table.Th>Product</Table.Th>
													<Table.Th>Unit price</Table.Th>
													<Table.Th>Quantity</Table.Th>
												</Table.Tr>
											</Table.Thead>
											<Table.Tbody>
												{context.products.map((product) => (
													<Table.Tr key={product.id}>
														<Table.Td>
															<Text fw={600}>{product.name}</Text>
															<Text c="dimmed" size="sm">
																{product.sku}
															</Text>
														</Table.Td>
														<Table.Td>
															{formatMoney({
																amountCents: product.unitPriceCents,
																currency: product.currency,
															})}
														</Table.Td>
														<Table.Td>
															<NumberInput
																aria-label={`Quantity of ${product.name}`}
																allowDecimal={false}
																min={0}
																onChange={(value) =>
																	send({
																		type: "CART.SET_QUANTITY",
																		productId: product.id,
																		quantity:
																			typeof value === "number" ? value : 0,
																	})
																}
																value={quantityByProductId.get(product.id) ?? 0}
																w={96}
															/>
														</Table.Td>
													</Table.Tr>
												))}
											</Table.Tbody>
										</Table>
									</Stack>
								</Card>
							</Grid.Col>

							<Grid.Col span={{ base: 12, md: 5 }}>
								<Stack gap="md">
									<Card withBorder>
										<Stack gap="sm">
											<Group justify="space-between">
												<Title order={2}>Cart</Title>
												<Text fw={700}>
													{formatMoney({
														amountCents: cartTotalCents,
														currency: cartCurrency,
													})}
												</Text>
											</Group>
											<Text c="dimmed" size="sm">
												{context.cartLines.length} selected products
											</Text>
											<Button
												disabled={context.cartLines.length === 0}
												loading={isSubmitting}
												onClick={() => send({ type: "ORDER.SUBMIT" })}
											>
												Submit order
											</Button>
										</Stack>
									</Card>

									<Card withBorder>
										<Stack gap="sm">
											<Title order={2}>Recent orders</Title>
											{context.orders.length === 0 ? (
												<Text c="dimmed">No orders yet.</Text>
											) : (
												context.orders.map((order) => (
													<Paper key={order.id} p="sm" withBorder>
														<Group justify="space-between">
															<Text fw={600}>{order.status}</Text>
															<Text>
																{formatMoney({
																	amountCents: order.totalCents,
																	currency: order.currency,
																})}
															</Text>
														</Group>
														<Text c="dimmed" size="sm">
															{order.lines.length} lines -{" "}
															{order.createdAt.toLocaleString()}
														</Text>
													</Paper>
												))
											)}
										</Stack>
									</Card>
								</Stack>
							</Grid.Col>
						</Grid>
					) : (
						<Card maw={520} mx="auto" withBorder>
							<Tabs defaultValue="sign-in">
								<Tabs.List grow>
									<Tabs.Tab value="sign-in">Sign in</Tabs.Tab>
									<Tabs.Tab value="sign-up">Create account</Tabs.Tab>
								</Tabs.List>

								<Tabs.Panel pt="md" value="sign-in">
									<form onSubmit={submitSignIn}>
										<Stack gap="sm">
											<TextInput
												label="Email"
												onChange={(event) =>
													setEmail(event.currentTarget.value)
												}
												required
												type="email"
												value={email}
											/>
											<PasswordInput
												label="Password"
												onChange={(event) =>
													setPassword(event.currentTarget.value)
												}
												required
												value={password}
											/>
											<Button loading={isSubmitting} type="submit">
												Sign in
											</Button>
										</Stack>
									</form>
								</Tabs.Panel>

								<Tabs.Panel pt="md" value="sign-up">
									<form onSubmit={submitSignUp}>
										<Stack gap="sm">
											<TextInput
												label="Company name"
												onChange={(event) =>
													setCompanyName(event.currentTarget.value)
												}
												required
												value={companyName}
											/>
											<TextInput
												label="Email"
												onChange={(event) =>
													setEmail(event.currentTarget.value)
												}
												required
												type="email"
												value={email}
											/>
											<PasswordInput
												minLength={8}
												label="Password"
												onChange={(event) =>
													setPassword(event.currentTarget.value)
												}
												required
												value={password}
											/>
											<Button loading={isSubmitting} type="submit">
												Create account
											</Button>
										</Stack>
									</form>
								</Tabs.Panel>
							</Tabs>
						</Card>
					)}
				</Stack>
			</Container>
		</MantineProvider>
	);
}

const rootElement = document.querySelector("#app");

if (rootElement === null) {
	document.body.textContent = "Application root not found.";
} else {
	createRoot(rootElement).render(
		<StrictMode>
			<App />
		</StrictMode>,
	);
}
