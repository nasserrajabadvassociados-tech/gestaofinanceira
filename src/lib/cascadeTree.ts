// Árvore de categorias em cascata
// Nível 1 > 2 > 3 > Item Final (com atributos preenchidos automaticamente)

export type PayerUnit = 'Escritorio_A' | 'Escritorio_B' | 'Pessoal_Socio';
export type LiabilityType = 'Fixo' | 'Variavel' | 'Risco_Critico';
export type LiabilityGroup = string;

export interface CascadeItem {
  id: string;
  label: string;
  emoji?: string;
  // Auto-preenchidos ao selecionar
  categoryName: string;
  categoryGroup: string;       // ESCRITORIO | PESSOAL | COMPARTILHADO
  categoryType: string;        // Fixa | Variavel_Fixa | Variavel_Risco
  categorySubcategory: string;
  legalType?: string;          // Custas_Processuais | Multas_Veiculos | ...
  impactRisk: number;          // 1-5
  isRecurrency?: boolean;      // se deve sugerir recorrência
  riskType?: 'fine' | 'protest' | null; // força abertura do módulo de risco
}

interface Level3 {
  label: string;
  emoji?: string;
  items: CascadeItem[];
}

interface Level2 {
  label: string;
  emoji?: string;
  groups: Record<string, Level3>;
}

export interface CascadeTree {
  [unit: string]: {
    [type: string]: Level2;
  };
}

export const CASCADE_TREE: CascadeTree = {
  Escritorio_A: {
    Fixo: {
      label: 'Custo Fixo',
      emoji: '🏛',
      groups: {
        Operacional: {
          label: 'Operacional',
          emoji: '🏢',
          items: [
            { id: 'aluguel', label: 'Aluguel', emoji: '🏠', categoryName: 'Aluguel / Condomínio', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Operacional', impactRisk: 3, isRecurrency: true },
            { id: 'condominio', label: 'Condomínio', emoji: '🏗', categoryName: 'Aluguel / Condomínio', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Operacional', impactRisk: 2, isRecurrency: true },
            { id: 'internet', label: 'Internet', emoji: '🌐', categoryName: 'Água / Internet', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Consumo', impactRisk: 2, isRecurrency: true },
            { id: 'telefone', label: 'Telefone / VOIP', emoji: '📞', categoryName: 'Água / Internet', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Consumo', impactRisk: 1, isRecurrency: true },
          ],
        },
        Sistemas: {
          label: 'Sistemas & Assinaturas',
          emoji: '💻',
          items: [
            { id: 'jurissmart', label: 'Software Jurídico', emoji: '⚖', categoryName: 'Sistemas / Software Jurídico', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Assinaturas', legalType: 'Assinaturas_Tokens', impactRisk: 2, isRecurrency: true },
            { id: 'token_oab', label: 'Token OAB / Certificado', emoji: '🔑', categoryName: 'Sistemas / Software Jurídico', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Assinaturas', legalType: 'Assinaturas_Tokens', impactRisk: 3, isRecurrency: true },
            { id: 'oab_anuidade', label: 'Anuidade OAB', emoji: '📋', categoryName: 'Sistemas / Software Jurídico', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Assinaturas', legalType: 'OAB', impactRisk: 3, isRecurrency: true },
          ],
        },
      },
    },
    Variavel: {
      label: 'Custo Variável',
      emoji: '📈',
      groups: {
        Consumo: {
          label: 'Consumo',
          emoji: '⚡',
          items: [
            { id: 'energia_a', label: 'Energia Elétrica', emoji: '💡', categoryName: 'Energia Elétrica', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Fixa', categorySubcategory: 'Consumo', impactRisk: 2, isRecurrency: true },
            { id: 'agua_a', label: 'Água', emoji: '💧', categoryName: 'Água / Internet', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Fixa', categorySubcategory: 'Consumo', impactRisk: 1, isRecurrency: true },
          ],
        },
        Parceiros: {
          label: 'Parceiros & Correspondentes',
          emoji: '🤝',
          items: [
            { id: 'honorarios', label: 'Honorários de Parceiro', emoji: '💼', categoryName: 'Honorários Parceiros', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Fixa', categorySubcategory: 'Parceiros', legalType: 'Custas_Processuais', impactRisk: 2 },
            { id: 'custas_gerais', label: 'Custas Processuais', emoji: '📄', categoryName: 'Custas de Urgência', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Risco', categorySubcategory: 'Risco', legalType: 'Custas_Processuais', impactRisk: 3 },
          ],
        },
      },
    },
    Risco_Critico: {
      label: 'Risco Crítico',
      emoji: '🚨',
      groups: {
        Risco: {
          label: 'Protestos & Multas',
          emoji: '⚠',
          items: [
            { id: 'protesto_a', label: 'Protesto em Cartório', emoji: '⚖', categoryName: 'Protestos em Cartório', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Risco', categorySubcategory: 'Risco', legalType: 'Protestos_Cartorio', impactRisk: 5, riskType: 'protest' },
            { id: 'multa_a', label: 'Multa de Trânsito', emoji: '🚗', categoryName: 'Multas de Trânsito', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Risco', categorySubcategory: 'Multas', legalType: 'Multas_Veiculos', impactRisk: 4, riskType: 'fine' },
          ],
        },
      },
    },
  },
  Escritorio_B: {
    Fixo: {
      label: 'Custo Fixo',
      emoji: '🏛',
      groups: {
        Operacional: {
          label: 'Operacional',
          emoji: '🏢',
          items: [
            { id: 'aluguel_b', label: 'Aluguel', emoji: '🏠', categoryName: 'Aluguel / Condomínio', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Operacional', impactRisk: 3, isRecurrency: true },
            { id: 'internet_b', label: 'Internet', emoji: '🌐', categoryName: 'Água / Internet', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Consumo', impactRisk: 2, isRecurrency: true },
            { id: 'token_b', label: 'Token / Software', emoji: '🔑', categoryName: 'Sistemas / Software Jurídico', categoryGroup: 'ESCRITORIO', categoryType: 'Fixa', categorySubcategory: 'Assinaturas', legalType: 'Assinaturas_Tokens', impactRisk: 2, isRecurrency: true },
          ],
        },
      },
    },
    Variavel: {
      label: 'Custo Variável',
      emoji: '📈',
      groups: {
        Consumo: {
          label: 'Consumo',
          emoji: '⚡',
          items: [
            { id: 'energia_b', label: 'Energia Elétrica', emoji: '💡', categoryName: 'Energia Elétrica', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Fixa', categorySubcategory: 'Consumo', impactRisk: 2, isRecurrency: true },
          ],
        },
      },
    },
    Risco_Critico: {
      label: 'Risco Crítico',
      emoji: '🚨',
      groups: {
        Risco: {
          label: 'Protestos & Multas',
          emoji: '⚠',
          items: [
            { id: 'protesto_b', label: 'Protesto em Cartório', emoji: '⚖', categoryName: 'Protestos em Cartório', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Risco', categorySubcategory: 'Risco', legalType: 'Protestos_Cartorio', impactRisk: 5, riskType: 'protest' },
            { id: 'multa_b', label: 'Multa de Trânsito', emoji: '🚗', categoryName: 'Multas de Trânsito', categoryGroup: 'ESCRITORIO', categoryType: 'Variavel_Risco', categorySubcategory: 'Multas', legalType: 'Multas_Veiculos', impactRisk: 4, riskType: 'fine' },
            { id: 'multa_ab', label: 'Multa Compartilhada A+B', emoji: '🚦', categoryName: 'Multa Compartilhada A+B', categoryGroup: 'COMPARTILHADO', categoryType: 'Variavel_Risco', categorySubcategory: 'Multas', legalType: 'Multas_Veiculos', impactRisk: 4, riskType: 'fine' },
          ],
        },
      },
    },
  },
  Pessoal_Socio: {
    Fixo: {
      label: 'Despesa Fixa',
      emoji: '🏠',
      groups: {
        Moradia: {
          label: 'Moradia',
          emoji: '🏡',
          items: [
            { id: 'aluguel_p', label: 'Aluguel Residencial', emoji: '🏠', categoryName: 'Moradia', categoryGroup: 'PESSOAL', categoryType: 'Fixa', categorySubcategory: 'Moradia', impactRisk: 2, isRecurrency: true },
            { id: 'condominio_p', label: 'Condomínio', emoji: '🏗', categoryName: 'Moradia', categoryGroup: 'PESSOAL', categoryType: 'Fixa', categorySubcategory: 'Moradia', impactRisk: 2, isRecurrency: true },
          ],
        },
        Assinaturas: {
          label: 'Assinaturas Pessoais',
          emoji: '📱',
          items: [
            { id: 'streaming', label: 'Streaming', emoji: '📺', categoryName: 'Assinaturas Pessoais', categoryGroup: 'PESSOAL', categoryType: 'Fixa', categorySubcategory: 'Assinaturas', impactRisk: 1, isRecurrency: true },
            { id: 'academia', label: 'Academia / Saúde', emoji: '💪', categoryName: 'Assinaturas Pessoais', categoryGroup: 'PESSOAL', categoryType: 'Fixa', categorySubcategory: 'Assinaturas', impactRisk: 1, isRecurrency: true },
          ],
        },
        Automoveis: {
          label: 'Automóveis',
          emoji: '🚗',
          items: [
            { id: 'ipva', label: 'IPVA', emoji: '📋', categoryName: 'IPVA / Seguro Veículo', categoryGroup: 'PESSOAL', categoryType: 'Fixa', categorySubcategory: 'Automóveis', impactRisk: 3 },
            { id: 'seguro_auto', label: 'Seguro do Veículo', emoji: '🛡', categoryName: 'IPVA / Seguro Veículo', categoryGroup: 'PESSOAL', categoryType: 'Fixa', categorySubcategory: 'Automóveis', impactRisk: 2, isRecurrency: true },
          ],
        },
      },
    },
    Variavel: {
      label: 'Despesa Variável',
      emoji: '📈',
      groups: {
        Automoveis: {
          label: 'Automóveis',
          emoji: '🔧',
          items: [
            { id: 'manutencao_auto', label: 'Manutenção Veículo', emoji: '🔧', categoryName: 'Manutenção Veículo', categoryGroup: 'PESSOAL', categoryType: 'Variavel_Fixa', categorySubcategory: 'Automóveis', impactRisk: 2 },
            { id: 'combustivel', label: 'Combustível', emoji: '⛽', categoryName: 'Manutenção Veículo', categoryGroup: 'PESSOAL', categoryType: 'Variavel_Fixa', categorySubcategory: 'Automóveis', impactRisk: 1 },
          ],
        },
        Fazendas: {
          label: 'Fazendas',
          emoji: '🌾',
          items: [
            { id: 'insumos', label: 'Insumos Agrícolas', emoji: '🌱', categoryName: 'Insumos Fazenda', categoryGroup: 'PESSOAL', categoryType: 'Variavel_Fixa', categorySubcategory: 'Fazendas', impactRisk: 2 },
            { id: 'folha_rural', label: 'Folha Rural (Diaristas)', emoji: '👨‍🌾', categoryName: 'Folha Rural', categoryGroup: 'PESSOAL', categoryType: 'Fixa', categorySubcategory: 'Fazendas', impactRisk: 2, isRecurrency: true },
            { id: 'maq_fazenda', label: 'Manutenção Máquinas', emoji: '🚜', categoryName: 'Manutenção Máquinas Fazenda', categoryGroup: 'PESSOAL', categoryType: 'Variavel_Fixa', categorySubcategory: 'Fazendas', impactRisk: 2 },
          ],
        },
        Lazer: {
          label: 'Lazer & Viagens',
          emoji: '✈',
          items: [
            { id: 'viagem', label: 'Viagem', emoji: '✈', categoryName: 'Viagens', categoryGroup: 'PESSOAL', categoryType: 'Variavel_Fixa', categorySubcategory: 'Viagens', impactRisk: 1 },
            { id: 'lazer_geral', label: 'Lazer Geral', emoji: '🎭', categoryName: 'Lazer', categoryGroup: 'PESSOAL', categoryType: 'Variavel_Fixa', categorySubcategory: 'Lazer', impactRisk: 1 },
          ],
        },
      },
    },
    Risco_Critico: {
      label: 'Risco Crítico',
      emoji: '🚨',
      groups: {
        Risco: {
          label: 'Multas Pessoais',
          emoji: '⚠',
          items: [
            { id: 'multa_p', label: 'Multa de Trânsito', emoji: '🚗', categoryName: 'IPVA / Seguro Veículo', categoryGroup: 'PESSOAL', categoryType: 'Variavel_Risco', categorySubcategory: 'Automóveis', legalType: 'Multas_Veiculos', impactRisk: 4, riskType: 'fine' },
          ],
        },
      },
    },
  },
};

export const UNIT_LABELS: Record<string, string> = {
  Escritorio_A: 'Escritório A',
  Escritorio_B: 'Escritório B',
  Pessoal_Socio: 'Pessoal do Sócio',
};

export const TYPE_LABELS: Record<string, string> = {
  Fixo: 'Custo Fixo',
  Variavel: 'Custo Variável',
  Risco_Critico: 'Risco Crítico',
};
