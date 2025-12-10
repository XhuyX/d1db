const EquipmentRepository = require('../repositories/MongoEquipmentRepository');
const AbilityParser = require('../utils/AbilityParser');
const CONSTANTS = require('../config/constants');

/**
 * StatsCalculationService - Business Logic for Stats Calculation
 * Single Responsibility: Calculate unit stats with equipment and support
 */
class StatsCalculationService {
  constructor() {
    this.equipmentRepository = new EquipmentRepository();
  }

  /**
   * Calculate final stats for a unit with equipment and support
   * Formula:
   * 1. Base stats from unit + 50% from support
   * 2. Equipment base stats (same type x1.2)
   * 3. Sum all % bonuses
   * 4. Apply % bonus to each part separately (unit stats, each equipment)
   * 5. Round down each part
   * 6. Sum all parts
   * @param {Object} unit - Unit object
   * @param {Array<string>} equipmentList - Array of equipment names
   * @param {Object|null} supportUnit - Support unit object
   * @returns {Promise<Object>} Calculated stats object
   */
  async calculateFinalStats(unit, equipmentList, supportUnit = null) {
    const allEquipment = await this.equipmentRepository.loadAll();
    const equipments = equipmentList
      .filter(name => name)
      .map(name => allEquipment.find(eq => eq.name === name))
      .filter(eq => eq);

    // Base stats from unit
    let baseHp = unit.maxHp || 0;
    let baseAtk = unit.maxAtk || 0;
    let baseDef = unit.maxDef || 0;

    // Add support unit stats (50% multiplier)
    if (supportUnit) {
      const supportMultiplier = CONSTANTS.STATS.SUPPORT_MULTIPLIER;
      baseHp += Math.floor((supportUnit.maxHp || 0) * supportMultiplier);
      baseAtk += Math.floor((supportUnit.maxAtk || 0) * supportMultiplier);
      baseDef += Math.floor((supportUnit.maxDef || 0) * supportMultiplier);
    }

    // Calculate equipment base stats (with same type bonus)
    const equipmentStats = equipments.map(eq => {
      const isSameType = eq.attribute === unit.attribute;
      const typeMultiplier = isSameType ? CONSTANTS.STATS.SAME_TYPE_MULTIPLIER : 1.0;

      return {
        hp: Math.floor((eq.hp || 0) * typeMultiplier),
        atk: Math.floor((eq.atk || 0) * typeMultiplier),
        def: Math.floor((eq.def || 0) * typeMultiplier),
        isSameType,
        equipment: eq
      };
    });

    // Sum all percentage bonuses
    let totalHpPercent = 0;
    let totalAtkPercent = 0;
    let totalDefPercent = 0;

    equipments.forEach(eq => {
      const isSameType = eq.attribute === unit.attribute;
      const abilityText = isSameType ? eq.abilitySameType : eq.abilityNotSameType;
      const bonuses = AbilityParser.parsePercentBonus(abilityText);
      
      totalHpPercent += bonuses.hpPercent;
      totalAtkPercent += bonuses.atkPercent;
      totalDefPercent += bonuses.defPercent;
    });

    // Calculate multiplier (1 + percent/100)
    const hpMultiplier = 1 + (totalHpPercent / 100);
    const atkMultiplier = 1 + (totalAtkPercent / 100);
    const defMultiplier = 1 + (totalDefPercent / 100);

    // Apply multiplier to unit base stats (round down)
    const unitFinalHp = Math.floor(baseHp * hpMultiplier);
    const unitFinalAtk = Math.floor(baseAtk * atkMultiplier);
    const unitFinalDef = Math.floor(baseDef * defMultiplier);

    // Apply multiplier to each equipment separately (round down)
    let equipmentFinalHp = 0;
    let equipmentFinalAtk = 0;
    let equipmentFinalDef = 0;

    equipmentStats.forEach(eqStat => {
      equipmentFinalHp += Math.floor(eqStat.hp * hpMultiplier);
      equipmentFinalAtk += Math.floor(eqStat.atk * atkMultiplier);
      equipmentFinalDef += Math.floor(eqStat.def * defMultiplier);
    });

    // Final stats = unit stats + sum of equipment stats
    const finalHp = unitFinalHp + equipmentFinalHp;
    const finalAtk = unitFinalAtk + equipmentFinalAtk;
    const finalDef = unitFinalDef + equipmentFinalDef;

    return {
      baseHp,
      baseAtk,
      baseDef,
      equipmentHp: equipmentStats.reduce((sum, eq) => sum + eq.hp, 0),
      equipmentAtk: equipmentStats.reduce((sum, eq) => sum + eq.atk, 0),
      equipmentDef: equipmentStats.reduce((sum, eq) => sum + eq.def, 0),
      totalHpPercent,
      totalAtkPercent,
      totalDefPercent,
      hpMultiplier,
      atkMultiplier,
      defMultiplier,
      unitFinalHp,
      unitFinalAtk,
      unitFinalDef,
      equipmentFinalHp,
      equipmentFinalAtk,
      equipmentFinalDef,
      finalHp,
      finalAtk,
      finalDef,
      equipments: equipments.map(eq => ({
        name: eq.name,
        englishName: eq.englishName,
        imageLink: eq.imageLink,
        attribute: eq.attribute,
        hp: eq.hp,
        atk: eq.atk,
        def: eq.def,
        isSameType: eq.attribute === unit.attribute,
        abilitySameType: eq.abilitySameType || '',
        abilityNotSameType: eq.abilityNotSameType || ''
      }))
    };
  }
}

module.exports = StatsCalculationService;

