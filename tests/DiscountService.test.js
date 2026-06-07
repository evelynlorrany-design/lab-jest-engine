const DiscountService = require('../src/DiscountService');

describe('DiscountService - Regras de Negócio e Limites', () => {
    let discountService;

    beforeEach(() => {
        discountService = new DiscountService();
    });

    // ── Validação de Entradas ──────────────────────────────────────────────

    describe('Validação de Entradas', () => {
        test('Deve lançar erro se o valor for negativo', () => {
            expect(() => discountService.calculate(-10, 'VIP')).toThrow('Valor da compra inválido');
        });

        test('Deve lançar erro se o valor for null', () => {
            expect(() => discountService.calculate(null, 'VIP')).toThrow('Valor da compra inválido');
        });

        test('Deve lançar erro se o valor for undefined', () => {
            expect(() => discountService.calculate(undefined, 'VIP')).toThrow('Valor da compra inválido');
        });

        test('Deve lançar erro se o valor for uma string', () => {
            expect(() => discountService.calculate('500', 'VIP')).toThrow('Valor da compra inválido');
        });

        test('Deve processar compra de R$0,00 sem lançar exceção', () => {
            // Arrange
            const amount = 0;
            const customerType = 'VIP';

            // Act
            const result = discountService.calculate(amount, customerType);

            // Assert
            expect(result).toBe(0);
        });
    });

    // ── Cliente Não Cadastrado ─────────────────────────────────────────────

    describe('Cliente Não Cadastrado', () => {
        test('Deve retornar 0 para tipo de cliente desconhecido', () => {
            // Arrange
            const amount = 300;
            const customerType = 'GUEST';

            // Act
            const result = discountService.calculate(amount, customerType);

            // Assert
            expect(result).toBe(0);
        });
    });

    // ── Regras VIP ────────────────────────────────────────────────────────

    describe('Regras VIP', () => {
        test('Deve retornar 10% de desconto para VIP com compra abaixo de R$1000', () => {
            expect(discountService.calculate(500, 'VIP')).toBe(50);
        });

        test('Deve retornar 20% de desconto para VIP com compra de R$1000 ou mais', () => {
            expect(discountService.calculate(1000, 'VIP')).toBe(200);
        });
    });

    // ── Regras REGULAR ────────────────────────────────────────────────────

    describe('Regras REGULAR', () => {
        test('Deve retornar 0 de desconto para REGULAR com compra abaixo de R$500', () => {
            expect(discountService.calculate(300, 'REGULAR')).toBe(0);
        });

        test('Deve retornar 5% de desconto para REGULAR com compra de R$500 ou mais', () => {
            expect(discountService.calculate(500, 'REGULAR')).toBe(25);
        });
    });

    // ── Análise de Valor Limite (test.each) ───────────────────────────────

    describe('Análise de Valor Limite - Teste Parametrizado', () => {
        test.each([
            ['VIP',      999.99, 999.99 * 0.10],
            ['VIP',     1000.00, 1000.00 * 0.20],
            ['REGULAR',  499.99, 0],
            ['REGULAR',  500.00, 500.00 * 0.05],
        ])(
            'Perfil %s | Compra R$%d → Desconto esperado: %d',
            (customerType, amount, expectedDiscount) => {
                const result = discountService.calculate(amount, customerType);
                expect(result).toBeCloseTo(expectedDiscount, 5);
            }
        );
    });
});
