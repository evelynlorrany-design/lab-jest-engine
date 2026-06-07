const OrderProcessor = require('../src/OrderProcessor');

describe('OrderProcessor - Mocks e Stubs', () => {
    let paymentGateway;
    let emailService;
    let orderProcessor;

    beforeEach(() => {
        paymentGateway = {
            charge: jest.fn(),
        };
        emailService = {
            sendReceipt: jest.fn(),
            sendFailureNotification: jest.fn(),
        };
        orderProcessor = new OrderProcessor(paymentGateway, emailService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    // ── Validação de Entrada (Guard Clauses) ──────────────────────────────

    describe('Validação de Entrada (Guard Clauses)', () => {
        test('Deve rejeitar a promise se user for null', async () => {
            await expect(orderProcessor.processOrder(null, 100))
                .rejects.toThrow('Usuário inválido');

            expect(paymentGateway.charge).not.toHaveBeenCalled();
        });

        test('Deve rejeitar a promise se user não tiver email', async () => {
            const userSemEmail = { id: 1 };

            await expect(orderProcessor.processOrder(userSemEmail, 100))
                .rejects.toThrow('Usuário inválido');

            expect(paymentGateway.charge).not.toHaveBeenCalled();
        });
    });

    // ── Caminho Feliz (pagamento aprovado) ────────────────────────────────

    describe('Caminho Feliz (pagamento aprovado)', () => {
        test('Deve retornar { status: SUCCESS } e enviar recibo com dados corretos', async () => {
            // Arrange
            const user = { id: 42, email: 'joao@email.com' };
            const amount = 250;
            paymentGateway.charge.mockResolvedValue(true);
            emailService.sendReceipt.mockResolvedValue(undefined);

            // Act
            const result = await orderProcessor.processOrder(user, amount);

            // Assert
            expect(result).toEqual({ status: 'SUCCESS' });
            expect(emailService.sendReceipt).toHaveBeenCalledWith('joao@email.com', 250);
            expect(emailService.sendFailureNotification).not.toHaveBeenCalled();
        });
    });

    // ── Caminho de Recusa (pagamento negado) ──────────────────────────────

    describe('Caminho de Recusa (pagamento negado)', () => {
        test('Deve lançar erro e notificar o usuário sem enviar recibo', async () => {
            // Arrange
            const user = { id: 99, email: 'maria@email.com' };
            paymentGateway.charge.mockResolvedValue(false);
            emailService.sendFailureNotification.mockResolvedValue(undefined);

            // Act & Assert
            await expect(orderProcessor.processOrder(user, 500))
                .rejects.toThrow('Pagamento recusado');

            expect(emailService.sendFailureNotification).toHaveBeenCalledWith('maria@email.com');
            expect(emailService.sendReceipt).not.toHaveBeenCalled();
        });
    });

    // ── Falha de Infraestrutura (erro de rede) ────────────────────────────

    describe('Falha de Infraestrutura (erro de rede)', () => {
        test('Deve propagar o erro de timeout se o gateway lançar exceção', async () => {
            // Arrange
            const user = { id: 7, email: 'ana@email.com' };
            paymentGateway.charge.mockRejectedValue(new Error('Timeout'));

            // Act & Assert
            await expect(orderProcessor.processOrder(user, 100))
                .rejects.toThrow('Timeout');
        });
    });
});
