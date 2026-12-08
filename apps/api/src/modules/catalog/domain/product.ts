type ProductProperties = {
	readonly id: string;
	readonly sku: string;
	readonly name: string;
	readonly unitPriceCents: number;
	readonly currency: string;
};

export class Product {
	private constructor(private readonly properties: ProductProperties) {}

	static fromPersistence(properties: ProductProperties): Product {
		return new Product(properties);
	}

	get id(): string {
		return this.properties.id;
	}

	get sku(): string {
		return this.properties.sku;
	}

	get name(): string {
		return this.properties.name;
	}

	get unitPriceCents(): number {
		return this.properties.unitPriceCents;
	}

	get currency(): string {
		return this.properties.currency;
	}
}
