const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Reset
  await prisma.employee.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.fine.deleteMany();
  await prisma.protest.deleteMany();
  await prisma.liability.deleteMany();
  await prisma.category.deleteMany();
  await prisma.unit.deleteMany();

  // UNIDADES
  const unitA = await prisma.unit.create({ data: { name: 'Escritório Unidade A', type: 'PJ' } });
  const unitB = await prisma.unit.create({ data: { name: 'Escritório Unidade B', type: 'PJ' } });
  const unitP = await prisma.unit.create({ data: { name: 'Contas Pessoais do Sócio', type: 'PF' } });

  // CATEGORIAS - PESSOAL
  const cats = [
    { name: 'Lazer', group: 'PESSOAL', type: 'Variavel_Fixa', subcategory: 'Lazer' },
    { name: 'Moradia', group: 'PESSOAL', type: 'Fixa', subcategory: 'Moradia' },
    { name: 'Assinaturas Pessoais', group: 'PESSOAL', type: 'Fixa', subcategory: 'Assinaturas' },
    { name: 'Viagens', group: 'PESSOAL', type: 'Variavel_Fixa', subcategory: 'Viagens' },
    { name: 'Compras Eventuais', group: 'PESSOAL', type: 'Variavel_Fixa', subcategory: 'Compras' },
    { name: 'IPVA / Seguro Veículo', group: 'PESSOAL', type: 'Fixa', subcategory: 'Automóveis' },
    { name: 'Manutenção Veículo', group: 'PESSOAL', type: 'Variavel_Fixa', subcategory: 'Automóveis' },
    { name: 'Insumos Fazenda', group: 'PESSOAL', type: 'Variavel_Fixa', subcategory: 'Fazendas' },
    { name: 'Folha Rural', group: 'PESSOAL', type: 'Fixa', subcategory: 'Fazendas' },
    { name: 'Manutenção Máquinas Fazenda', group: 'PESSOAL', type: 'Variavel_Fixa', subcategory: 'Fazendas' },
    // ESCRITÓRIOS
    { name: 'Aluguel / Condomínio', group: 'ESCRITORIO', type: 'Fixa', subcategory: 'Operacional' },
    { name: 'Sistemas / Software Jurídico', group: 'ESCRITORIO', type: 'Fixa', subcategory: 'Assinaturas' },
    { name: 'Energia Elétrica', group: 'ESCRITORIO', type: 'Variavel_Fixa', subcategory: 'Consumo' },
    { name: 'Água / Internet', group: 'ESCRITORIO', type: 'Variavel_Fixa', subcategory: 'Consumo' },
    { name: 'Honorários Parceiros', group: 'ESCRITORIO', type: 'Variavel_Fixa', subcategory: 'Parceiros' },
    { name: 'Protestos em Cartório', group: 'ESCRITORIO', type: 'Variavel_Risco', subcategory: 'Risco' },
    { name: 'Custas de Urgência', group: 'ESCRITORIO', type: 'Variavel_Risco', subcategory: 'Risco' },
    { name: 'Multas de Trânsito', group: 'ESCRITORIO', type: 'Variavel_Risco', subcategory: 'Multas' },
    // COMPARTILHADO
    { name: 'Multa Compartilhada A+B', group: 'COMPARTILHADO', type: 'Variavel_Risco', subcategory: 'Multas' },
    { name: 'Custo Compartilhado', group: 'COMPARTILHADO', type: 'Variavel_Fixa', subcategory: 'Operacional' },
  ];

  for (const cat of cats) {
    await prisma.category.create({ data: cat });
  }

  console.log(`✅ Seed concluído: ${cats.length} categorias + 3 unidades criadas.`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => await prisma.$disconnect());
