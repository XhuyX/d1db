/**
 * AbilityParser - Utility for parsing ability text
 * Single Responsibility: Parse ability text and extract information
 */
class AbilityParser {
  /**
   * Parse percentage bonus from ability text
   * Returns object with hpPercent, atkPercent, defPercent
   * @param {string} abilityText - Ability text to parse
   * @returns {Object} Object with hpPercent, atkPercent, defPercent
   */
  static parsePercentBonus(abilityText) {
    const result = { hpPercent: 0, atkPercent: 0, defPercent: 0 };
    if (!abilityText) return result;

    // Find all percentage values
    const percentMatches = abilityText.match(/(\d+)%/g);
    if (!percentMatches) return result;

    percentMatches.forEach(match => {
      const percent = parseInt(match);
      const lowerText = abilityText.toLowerCase();
      
      // Check what stat this percentage applies to
      if (lowerText.includes('atk') || lowerText.includes('攻撃') || lowerText.includes('attack')) {
        result.atkPercent += percent;
      } else if (lowerText.includes('hp') || lowerText.includes('hp') || lowerText.includes('health')) {
        result.hpPercent += percent;
      } else if (lowerText.includes('def') || lowerText.includes('防御') || lowerText.includes('defense')) {
        result.defPercent += percent;
      } else {
        // If no specific stat mentioned, assume it applies to all
        result.hpPercent += percent;
        result.atkPercent += percent;
        result.defPercent += percent;
      }
    });

    return result;
  }

  /**
   * Check if ability is party-wide
   * @param {string} abilityText - Ability text to check
   * @returns {boolean}
   */
  static isPartyWideAbility(abilityText) {
    if (!abilityText) return false;
    const lowerAbility = abilityText.toLowerCase();
    return lowerAbility.includes('all') || lowerAbility.includes('party') || 
           lowerAbility.includes('team') || lowerAbility.includes('全') ||
           lowerAbility.includes('tất cả') || lowerAbility.includes('toàn bộ');
  }

  /**
   * Check if ability is a debuff
   * @param {string} abilityText - Ability text to check
   * @returns {boolean}
   */
  static isDebuff(abilityText) {
    if (!abilityText) return false;
    const lowerAbility = abilityText.toLowerCase();
    // Exclude positive effects like "reduce damage taken" (which is a buff)
    if (lowerAbility.includes('reduce damage taken') || lowerAbility.includes('reduce damage received') ||
        lowerAbility.includes('giảm sát thương nhận') || lowerAbility.includes('減傷')) {
      return false; // This is a buff, not a debuff
    }
    return lowerAbility.includes('decrease') || lowerAbility.includes('reduce') ||
           lowerAbility.includes('lower') || lowerAbility.includes('debuff') ||
           lowerAbility.includes('giảm') || lowerAbility.includes('hạ') ||
           lowerAbility.includes('減') || lowerAbility.includes('down') ||
           (lowerAbility.includes('-') && (lowerAbility.includes('%') || lowerAbility.includes('atk') || lowerAbility.includes('hp') || lowerAbility.includes('def')));
  }
}

module.exports = AbilityParser;

