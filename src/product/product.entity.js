
export class ProductEntity {
    #productCode;
    #productName;
    #productType;
    #category;
    #unit;
    #price;
    #volume;
    #imageUrl;
    #sizes = [];
    #recipe;

    constructor(jsonData = {}) {
        const data = jsonData;

        this.#productCode = data.product_code || "";
        this.#productName = data.product_name || "";
        this.#productType = data.product_type || "processed";
        this.#category = data.category ? new Category(data.category) : null;
        this.#unit = data.unit || "ml";
        this.#price = data.price || 0;
        this.#volume = data.volume || 0;
        this.#imageUrl = data.image_url || null;

        if (Array.isArray(data.sizes)) {
            this.#sizes = data.sizes.map(sizeData => new Size(sizeData));
        }

        this.#recipe = data.recipe ? new Recipe(data.recipe) : null;
    }

    get productCode() { return this.#productCode; }
    set productCode(val) { this.#productCode = val; }

    get productName() { return this.#productName; }
    set productName(val) { this.#productName = val; }

    get productType() { return this.#productType; }
    set productType(val) { this.#productType = val; }

    get category() { return this.#category; }
    set category(val) { this.#category = val; }

    get unit() { return this.#unit; }
    set unit(val) { this.#unit = val; }

    get price() { return this.#price; }
    set price(val) { this.#price = val; }

    get volume() { return this.#volume; }
    set volume(val) { this.#volume = val; }

    get imageUrl() { return this.#imageUrl; }
    set imageUrl(val) { this.#imageUrl = val; }

    get sizes() { return this.#sizes; }
    set sizes(val) { this.#sizes = val; }

    get recipe() { return this.#recipe; }
    set recipe(val) { this.#recipe = val; }

    toRawObject() {
        return {
            product_code: this.#productCode,
            product_name: this.#productName,
            product_type: this.#productType,
            category: this.#category ? this.#category.toRawObject() : null,
            unit: this.#unit,
            price: this.#price,
            volume: this.#volume,
            image_url: this.#imageUrl,
            sizes: this.#sizes.map(size => size.toRawObject()),
            recipe: this.#recipe ? this.#recipe.toRawObject() : null
        };
    }
}

export class Category {
    #categoryId;
    #categoryCode;
    #categoryName;

    constructor(data = {}) {
        this.#categoryId = data.category_id || null;
        this.#categoryCode = data.category_code || "";
        this.#categoryName = data.category_name || "";
    }

    get categoryId() { return this.#categoryId; }
    set categoryId(val) { this.#categoryId = val; }

    get categoryCode() { return this.#categoryCode; }
    set categoryCode(val) { this.#categoryCode = val; }

    get categoryName() { return this.#categoryName; }
    set categoryName(val) { this.#categoryName = val; }

    toRawObject() {
        return {
            category_id: this.#categoryId,
            category_code: this.#categoryCode,
            category_name: this.#categoryName
        };
    }
}

class Size {
    #sizeCode;
    #sizeName;
    #extraPrice;
    #ingredientPercentage;

    constructor(data = {}) {
        this.#sizeCode = data.size_code || "";
        this.#sizeName = data.size_name || "";
        this.#extraPrice = data.extra_price || 0;
        this.#ingredientPercentage = data.ingredient_percentage || 100;
    }

    get sizeCode() { return this.#sizeCode; }
    set sizeCode(val) { this.#sizeCode = val; }

    get sizeName() { return this.#sizeName; }
    set sizeName(val) { this.#sizeName = val; }

    get extraPrice() { return this.#extraPrice; }
    set extraPrice(val) { this.#extraPrice = val; }

    get ingredientPercentage() { return this.#ingredientPercentage; }
    set ingredientPercentage(val) { this.#ingredientPercentage = val; }

    toRawObject() {
        return {
            size_code: this.#sizeCode,
            size_name: this.#sizeName,
            extra_price: this.#extraPrice,
            ingredient_percentage: this.#ingredientPercentage
        };
    }
}

class RecipeDetail {
    #unit;
    #quantity;
    #ingredientCode;
    #ingredientName;

    constructor(data = {}) {
        this.#unit = data.unit || "";
        this.#quantity = data.quantity || 0;
        this.#ingredientCode = data.ingredient_code || "";
        this.#ingredientName = data.ingredient_name || "";
    }

    get unit() { return this.#unit; }
    set unit(val) { this.#unit = val; }

    get quantity() { return this.#quantity; }
    set quantity(val) { this.#quantity = val; }

    get ingredientCode() { return this.#ingredientCode; }
    set ingredientCode(val) { this.#ingredientCode = val; }

    get ingredientName() { return this.#ingredientName; }
    set ingredientName(val) { this.#ingredientName = val; }

    toRawObject() {
        return {
            unit: this.#unit,
            quantity: this.#quantity,
            ingredient_code: this.#ingredientCode,
            ingredient_name: this.#ingredientName
        };
    }
}

class Recipe {
    #recipeCode;
    #recipeDetails = [];

    constructor(data = {}) {
        this.#recipeCode = data.recipe_code || "";
        if (Array.isArray(data.recipe_details)) {
            this.#recipeDetails = data.recipe_details.map(detail => new RecipeDetail(detail));
        }
    }

    get recipeCode() { return this.#recipeCode; }
    set recipeCode(val) { this.#recipeCode = val; }

    get recipeDetails() { return this.#recipeDetails; }
    set recipeDetails(val) { this.#recipeDetails = val; }

    toRawObject() {
        return {
            recipe_code: this.#recipeCode,
            recipe_details: this.#recipeDetails.map(detail => detail.toRawObject())
        };
    }
}
