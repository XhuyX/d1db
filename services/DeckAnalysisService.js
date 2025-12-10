const AbilityParser = require('../utils/AbilityParser');

/**
 * DeckAnalysisService - Business Logic for Deck Analysis
 * Single Responsibility: Analyze deck buffs, debuffs, and abilities
 */
class DeckAnalysisService {
  /**
   * Analyze buffs and debuffs for a deck
   * @param {Array} mainUnits - Array of main unit objects
   * @param {Array} supportUnits - Array of support unit objects
   * @param {Array} mainEquipment - Array of equipment arrays for main units
   * @param {Array} allEquipment - Array of all equipment objects
   * @returns {Object} Object with individualBuffs, individualDebuffs, partyBuffs, partyDebuffs
   */
  analyzeBuffsAndDebuffs(mainUnits, supportUnits, mainEquipment, allEquipment) {
    const individualBuffs = [];
    const individualDebuffs = [];
    const partyBuffs = [];
    const partyDebuffs = [];

    // Process main units
    mainUnits.forEach((unit, index) => {
      if (!unit) return;
      
      const buffs = [];
      const debuffs = [];
      
      // Collect all abilities
      const allAbilities = [
        { text: unit.abi1, source: 'Ability 1' },
        { text: unit.abi2, source: 'Ability 2' },
        { text: unit.spAbi, source: 'Support Ability' },
        { text: unit.awkn1, source: 'Awakening 1' },
        { text: unit.awkn2, source: 'Awakening 2' },
        { text: unit.awkn3, source: 'Awakening 3' }
      ].filter(a => a.text);
      
      allAbilities.forEach(ability => {
        if (AbilityParser.isDebuff(ability.text)) {
          if (AbilityParser.isPartyWideAbility(ability.text)) {
            partyDebuffs.push({
              unitName: unit.name,
              unitImage: unit.imgLink,
              isSsr: unit.isSsr,
              ability: ability.text,
              source: ability.source
            });
          } else {
            debuffs.push({ source: ability.source, text: ability.text });
          }
        } else {
          if (AbilityParser.isPartyWideAbility(ability.text)) {
            partyBuffs.push({
              unitName: unit.name,
              unitImage: unit.imgLink,
              isSsr: unit.isSsr,
              ability: ability.text,
              source: ability.source
            });
          } else {
            buffs.push({ source: ability.source, text: ability.text });
          }
        }
      });
      
      // Also check equipment abilities
      const equipmentList = mainEquipment[index] || [];
      equipmentList.forEach(equipName => {
        if (equipName) {
          const equip = allEquipment.find(e => e.name === equipName);
          if (equip) {
            const isSameType = equip.attribute === unit.attribute;
            const abilityText = isSameType ? equip.abilitySameType : equip.abilityNotSameType;
            if (abilityText) {
              if (AbilityParser.isDebuff(abilityText)) {
                debuffs.push({ source: `Equipment: ${equip.englishName || equip.name}`, text: abilityText });
              } else {
                buffs.push({ source: `Equipment: ${equip.englishName || equip.name}`, text: abilityText });
              }
            }
          }
        }
      });
      
      if (buffs.length > 0) {
        individualBuffs.push({
          unitName: unit.name,
          unitImage: unit.imgLink,
          isSsr: unit.isSsr,
          buffs: buffs
        });
      }
      
      if (debuffs.length > 0) {
        individualDebuffs.push({
          unitName: unit.name,
          unitImage: unit.imgLink,
          isSsr: unit.isSsr,
          debuffs: debuffs
        });
      }
    });

    // Process support units
    supportUnits.forEach((supportUnit, index) => {
      if (!supportUnit || !supportUnit.spAbi) return;
      
      const supportAbility = supportUnit.spAbi;
      const isPartyWide = AbilityParser.isPartyWideAbility(supportAbility);
      const isDebuffAbility = AbilityParser.isDebuff(supportAbility);
      
      if (isDebuffAbility) {
        if (isPartyWide) {
          partyDebuffs.push({
            unitName: supportUnit.name,
            unitImage: supportUnit.imgLink,
            isSsr: supportUnit.isSsr,
            ability: supportAbility,
            source: 'Support Ability',
            isSupport: true
          });
        } else {
          // Individual debuff - add to the main unit at this slot
          const mainUnit = mainUnits[index];
          if (mainUnit) {
            let unitDebuffEntry = individualDebuffs.find(d => d.unitName === mainUnit.name);
            if (!unitDebuffEntry) {
              unitDebuffEntry = {
                unitName: mainUnit.name,
                unitImage: mainUnit.imgLink,
                isSsr: mainUnit.isSsr,
                debuffs: []
              };
              individualDebuffs.push(unitDebuffEntry);
            }
            unitDebuffEntry.debuffs.push({
              source: `Support Ability (${supportUnit.name})`,
              text: supportAbility
            });
          }
        }
      } else {
        if (isPartyWide) {
          partyBuffs.push({
            unitName: supportUnit.name,
            unitImage: supportUnit.imgLink,
            isSsr: supportUnit.isSsr,
            ability: supportAbility,
            source: 'Support Ability',
            isSupport: true
          });
        } else {
          // Individual buff - add to the main unit at this slot
          const mainUnit = mainUnits[index];
          if (mainUnit) {
            let unitBuffEntry = individualBuffs.find(b => b.unitName === mainUnit.name);
            if (!unitBuffEntry) {
              unitBuffEntry = {
                unitName: mainUnit.name,
                unitImage: mainUnit.imgLink,
                isSsr: mainUnit.isSsr,
                buffs: []
              };
              individualBuffs.push(unitBuffEntry);
            }
            unitBuffEntry.buffs.push({
              source: `Support Ability (${supportUnit.name})`,
              text: supportAbility
            });
          }
        }
      }
    });

    return {
      individualBuffs,
      individualDebuffs,
      partyBuffs,
      partyDebuffs
    };
  }
}

module.exports = DeckAnalysisService;

