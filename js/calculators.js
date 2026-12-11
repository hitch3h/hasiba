/* Hasiba.online - All 24 Calculators Pure Math Engine + DOM Controllers */
(function (global) {
  'use strict';

  var DEFAULT_FX_RATES = {
    USD: 1.0,
    EUR: 0.92,
    GBP: 0.79,
    SAR: 3.75,
    AED: 3.6725,
    QAR: 3.64,
    KWD: 0.307,
    JOD: 0.709,
    EGP: 49.5,
    DZD: 134.5,
    MAD: 9.85,
    TND: 3.12,
    LBP: 89500,
    IQD: 1310,
    TRY: 34.5
  };

  function isValidNum(n) {
    return typeof n === 'number' && isFinite(n) && !isNaN(n);
  }

  var MathEngine = {
    DEFAULT_FX_RATES: DEFAULT_FX_RATES,

    calcLoan: function (amount, downPayment, annualRate, duration, unit) {
      var dp = downPayment || 0;
      if (!isValidNum(amount) || amount <= 0) return { error: 'errEmpty' };
      if (!isValidNum(dp) || dp < 0) return { error: 'errNegative' };
      if (dp >= amount) return { error: 'errImpossible' };
      if (!isValidNum(annualRate) || annualRate < 0 || annualRate > 50) return { error: 'errImpossible' };
      if (!isValidNum(duration) || duration <= 0) return { error: 'errEmpty' };

      var n = unit === 'years' ? Math.round(duration * 12) : Math.round(duration);
      if (n <= 0 || n > 1200) return { error: 'errImpossible' };

      var principal = amount - dp;
      var r = annualRate / 12 / 100;
      var monthly = r === 0
        ? principal / n
        : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

      if (!isFinite(monthly)) return { error: 'errImpossible' };

      var totalPayment = monthly * n;
      var totalInterest = totalPayment - principal;

      var schedule = [];
      var balance = principal;
      for (var m = 1; m <= n; m++) {
        var interestPart = balance * r;
        var principalPart = monthly - interestPart;
        if (m === n) {
          principalPart = balance;
          balance = 0;
        } else {
          balance = Math.max(0, balance - principalPart);
        }
        schedule.push({
          month: m,
          payment: monthly,
          principal: principalPart,
          interest: interestPart,
          balance: balance
        });
      }

      return {
        principal: principal,
        months: n,
        monthlyPayment: monthly,
        totalPayment: totalPayment,
        totalInterest: totalInterest,
        schedule: schedule
      };
    },

    calcZakat: function (cash, gold, silver, trade, debts, madhab, goldPrice, silverPrice) {
      var vals = [cash, gold, silver, trade, debts];
      for (var i = 0; i < vals.length; i++) {
        if (!isValidNum(vals[i]) || vals[i] < 0) return { error: 'errNegative' };
      }
      if (!isValidNum(goldPrice) || goldPrice <= 0 || !isValidNum(silverPrice) || silverPrice <= 0) {
        return { error: 'errEmpty' };
      }
      var grossAssets = cash + gold + silver + trade;
      var totalWealth = grossAssets - debts;
      var nisab = madhab === 'hanafi' ? 595 * silverPrice : 85 * goldPrice;
      var eligible = totalWealth >= nisab && totalWealth > 0;
      var zakatDue = eligible ? totalWealth * 0.025 : 0;

      return {
        grossAssets: grossAssets,
        debts: debts,
        totalWealth: totalWealth,
        nisab: nisab,
        eligible: eligible,
        zakatDue: zakatDue
      };
    },

    calcInheritance: function (estate, spouse, sons, daughters, father, mother, mode, otherSpousePct) {
      if (!isValidNum(estate) || estate <= 0) return { error: 'errEmpty' };
      if (sons < 0 || daughters < 0 || sons > 10 || daughters > 10) return { error: 'errImpossible' };

      var lawMode = mode || 'sharia';
      var hasChildren = sons > 0 || daughters > 0;
      var shares = [];

      if (lawMode === 'other') {
        var customSpPct = isValidNum(otherSpousePct) ? Math.max(0, Math.min(100, otherSpousePct)) : 50;
        var spF = spouse !== 'none' ? customSpPct / 100 : 0;
        var remF = Math.max(0, 1 - spF);
        var kidCount = sons + daughters;
        var parentCount = (father ? 1 : 0) + (mother ? 1 : 0);

        if (spouse !== 'none') {
          shares.push({
            key: spouse,
            count: 1,
            fraction: spF,
            amount: estate * spF,
            note: 'Custom / Civil Law Spouse Share (' + customSpPct.toFixed(0) + '%)'
          });
        }
        if (kidCount > 0) {
          if (sons > 0) {
            var sF = remF * (sons / kidCount);
            shares.push({ key: 'sons', count: sons, fraction: sF, amount: estate * sF, note: 'Equal Child Share (Civil Mode)' });
          }
          if (daughters > 0) {
            var dF = remF * (daughters / kidCount);
            shares.push({ key: 'daughters', count: daughters, fraction: dF, amount: estate * dF, note: 'Equal Child Share (Civil Mode)' });
          }
        } else if (parentCount > 0) {
          if (father) shares.push({ key: 'father', count: 1, fraction: remF / parentCount, amount: estate * (remF / parentCount), note: 'Equal Parent Remainder' });
          if (mother) shares.push({ key: 'mother', count: 1, fraction: remF / parentCount, amount: estate * (remF / parentCount), note: 'Equal Parent Remainder' });
        } else if (remF > 0) {
          shares.push({ key: 'remainder_expert', count: 1, fraction: remF, amount: estate * remF, note: 'Remaining estate per local civil law / will' });
          return { consultExpert: true, shares: shares };
        }
        return { consultExpert: false, shares: shares };
      }

      if (!hasChildren && !father && !mother) {
        if (spouse === 'none') {
          return { consultExpert: true, shares: [] };
        }
        var spShareOnly = spouse === 'husband' ? 0.5 : 0.25;
        shares.push({
          key: spouse,
          count: 1,
          fraction: spShareOnly,
          amount: estate * spShareOnly,
          note: spouse === 'husband' ? '1/2 (لا يوجد فرع وارث)' : '1/4 (لا يوجد فرع وارث)'
        });
        shares.push({
          key: 'remainder_expert',
          count: 1,
          fraction: 1 - spShareOnly,
          amount: estate * (1 - spShareOnly),
          note: 'الباقي يُراجع فيه عالم شرعي (ذوو الأرحام/العصبة)'
        });
        return { consultExpert: true, shares: shares };
      }

      var spFrac = 0;
      var spNote = '';
      if (spouse === 'husband') {
        spFrac = hasChildren ? 0.25 : 0.5;
        spNote = hasChildren ? '1/4 لوجود الفرع الوارث' : '1/2 لعدم وجود الفرع الوارث';
      } else if (spouse === 'wife') {
        spFrac = hasChildren ? 0.125 : 0.25;
        spNote = hasChildren ? '1/8 لوجود الفرع الوارث' : '1/4 لعدم وجود الفرع الوارث';
      }

      var mFrac = 0;
      var mNote = '';
      var fFrac = 0;
      var fNote = '';
      var sonFracTotal = 0;
      var sonNote = '';
      var dauFracTotal = 0;
      var dauNote = '';

      if (!hasChildren && father && mother && spouse !== 'none') {
        var remAfterSp = 1 - spFrac;
        mFrac = remAfterSp / 3;
        mNote = 'ثلث الباقي (المسألة العمرية)';
        fFrac = remAfterSp - mFrac;
        fNote = 'الباقي تعصيباً';
      } else {
        if (mother) {
          mFrac = hasChildren ? 1 / 6 : 1 / 3;
          mNote = hasChildren ? '1/6 لوجود الفرع الوارث' : '1/3 لعدم وجود الفرع الوارث';
        }

        if (lawMode === 'tunisia' && hasChildren) {
          if (father) {
            fFrac = 1 / 6;
            fNote = '1/6 فرضاً للأب';
          }
          var remTunisia = Math.max(0, 1 - spFrac - mFrac - fFrac);
          var totalKidsT = sons + daughters;
          if (sons > 0) {
            sonFracTotal = remTunisia * (sons / totalKidsT);
            sonNote = 'قسمة متساوية 1:1 (قانون المساواة / تونس)';
          }
          if (daughters > 0) {
            dauFracTotal = remTunisia * (daughters / totalKidsT);
            dauNote = 'قسمة متساوية 1:1 (قانون المساواة / تونس)';
          }
        } else if (sons > 0) {
          if (father) {
            fFrac = 1 / 6;
            fNote = '1/6 فرضاً لوجود الابن';
          }
          var remForKids = Math.max(0, 1 - spFrac - mFrac - fFrac);
          var units = sons * 2 + daughters;
          sonFracTotal = remForKids * ((sons * 2) / units);
          sonNote = daughters > 0 ? 'تعصيباً للذكر مثل حظ الأنثيين' : 'الباقي تعصيباً بالتساوي';
          if (daughters > 0) {
            dauFracTotal = remForKids * (daughters / units);
            dauNote = 'تعصيباً مع الابن (للذكر مثل حظ الأنثيين)';
          }
        } else if (daughters > 0) {
          dauFracTotal = daughters === 1 ? 0.5 : 2 / 3;
          dauNote = daughters === 1 ? '1/2 فرضاً (بنت واحدة)' : '2/3 فرضاً (بنتان فأكثر)';
          if (father) {
            fFrac = 1 / 6;
          }
          var fixedSum = spFrac + mFrac + fFrac + dauFracTotal;
          if (fixedSum > 1.000001) {
            spFrac /= fixedSum;
            mFrac /= fixedSum;
            fFrac /= fixedSum;
            dauFracTotal /= fixedSum;
            if (father) fNote = '1/6 مع العول';
            dauNote += ' (مع العول)';
          } else if (fixedSum < 0.999999) {
            var rem = 1 - fixedSum;
            if (father) {
              fFrac += rem;
              fNote = '1/6 فرضاً + الباقي تعصيباً';
            } else {
              var bloodSum = mFrac + dauFracTotal;
              if (bloodSum > 0) {
                mFrac += rem * (mFrac / bloodSum);
                dauFracTotal += rem * (dauFracTotal / bloodSum);
                if (mother) mNote += ' + الرد';
                dauNote += ' + الرد';
              }
            }
          } else {
            if (father) fNote = '1/6 فرضاً';
          }
        } else {
          if (father) {
            fFrac = Math.max(0, 1 - spFrac - mFrac);
            fNote = 'الباقي تعصيباً';
          } else if (mother) {
            mFrac = 1 - spFrac;
            mNote = spouse !== 'none' ? '1/3 فرضاً + الباقي رداً' : 'التركة كاملة فرضاً ورداً';
          }
        }
      }

      if (spouse !== 'none') shares.push({ key: spouse, count: 1, fraction: spFrac, amount: estate * spFrac, note: spNote });
      if (father) shares.push({ key: 'father', count: 1, fraction: fFrac, amount: estate * fFrac, note: fNote });
      if (mother) shares.push({ key: 'mother', count: 1, fraction: mFrac, amount: estate * mFrac, note: mNote });
      if (sons > 0) shares.push({ key: 'sons', count: sons, fraction: sonFracTotal, amount: estate * sonFracTotal, note: sonNote });
      if (daughters > 0) shares.push({ key: 'daughters', count: daughters, fraction: dauFracTotal, amount: estate * dauFracTotal, note: dauNote });

      return { consultExpert: false, shares: shares };
    },

    calcGold: function (weight, karat, price24k, makingPct, taxPct) {
      var factors = { 24: 1, 22: 0.916, 21: 0.875, 18: 0.75 };
      if (!isValidNum(weight) || weight <= 0 || !isValidNum(price24k) || price24k <= 0) return { error: 'errEmpty' };
      if (!isValidNum(makingPct) || makingPct < 0 || !isValidNum(taxPct) || taxPct < 0) return { error: 'errNegative' };

      var factor = factors[karat] || 1;
      var pricePerGram = price24k * factor;
      var goldValue = weight * pricePerGram;
      var making = goldValue * (makingPct / 100);
      var tax = (goldValue + making) * (taxPct / 100);
      var total = goldValue + making + tax;

      var karats = [24, 22, 21, 18].map(function (k) {
        var f = factors[k];
        var ppg = price24k * f;
        var gv = weight * ppg;
        var mk = gv * (makingPct / 100);
        var tx = (gv + mk) * (taxPct / 100);
        return { karat: k, purity: f * 100, pricePerGram: ppg, goldValue: gv, total: gv + mk + tx };
      });

      return {
        pricePerGram: pricePerGram,
        goldValue: goldValue,
        making: making,
        tax: tax,
        total: total,
        karats: karats
      };
    },

    calcCurrency: function (amount, from, to, rates) {
      if (!isValidNum(amount) || amount < 0) return { error: 'errNegative' };
      var rFrom = rates[from];
      var rTo = rates[to];
      if (!rFrom || !rTo || rFrom <= 0 || rTo <= 0) return { error: 'errImpossible' };
      var usdAmount = from === 'USD' ? amount : amount / rFrom;
      var result = to === 'USD' ? usdAmount : usdAmount * rTo;
      var unitRate = (from === 'USD' ? 1 : 1 / rFrom) * (to === 'USD' ? 1 : rTo);
      var reverseRate = 1 / unitRate;
      return { result: result, unitRate: unitRate, reverseRate: reverseRate };
    },

    calcPercentage: function (mode, x, y) {
      if (!isValidNum(x) || !isValidNum(y)) return { error: 'errEmpty' };
      if (mode === 1) {
        var val1 = (y * x) / 100;
        return { value: val1, formula: y + ' × ' + x + ' / 100 = ' + val1 };
      }
      if (mode === 2) {
        if (y === 0) return { error: 'errImpossible' };
        var val2 = (x / y) * 100;
        return { value: val2, formula: '(' + x + ' / ' + y + ') × 100 = ' + val2.toFixed(2) + '%' };
      }
      if (mode === 3) {
        if (x === 0) return { error: 'errImpossible' };
        var val3 = ((y - x) / x) * 100;
        return {
          value: val3,
          direction: val3 > 0 ? 'increase' : val3 < 0 ? 'decrease' : 'same',
          formula: '((' + y + ' - ' + x + ') / ' + x + ') × 100 = ' + val3.toFixed(2) + '%'
        };
      }
      return { error: 'errImpossible' };
    },

    calcCompound: function (initial, monthly, annualRate, years) {
      if (!isValidNum(initial) || initial < 0 || !isValidNum(monthly) || monthly < 0 || !isValidNum(annualRate) || annualRate < 0) {
        return { error: 'errNegative' };
      }
      if (!isValidNum(years) || years <= 0 || years > 100) return { error: 'errImpossible' };

      var r = annualRate / 12 / 100;
      var n = Math.round(years * 12);
      var fv = r > 0
        ? initial * Math.pow(1 + r, n) + monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r)
        : initial + monthly * n;

      var totalContributions = initial + monthly * n;
      var totalInterest = fv - totalContributions;

      var yearly = [];
      var bal = initial;
      for (var y = 1; y <= Math.round(years); y++) {
        for (var m = 1; m <= 12; m++) {
          bal = (bal + monthly) * (1 + r);
        }
        var contrib = initial + monthly * (y * 12);
        yearly.push({
          year: y,
          contributions: contrib,
          interest: bal - contrib,
          balance: bal
        });
      }

      return {
        finalAmount: fv,
        totalContributions: totalContributions,
        totalInterest: totalInterest,
        yearly: yearly
      };
    },

    calcSalary: function (gross, taxPct, insurancePct, other, bonus) {
      if (!isValidNum(gross) || gross <= 0) return { error: 'errEmpty' };
      if ([taxPct, insurancePct, other, bonus].some(function (v) { return !isValidNum(v) || v < 0; })) {
        return { error: 'errNegative' };
      }
      if (taxPct + insurancePct > 100) return { error: 'errImpossible' };
      var taxAmount = gross * (taxPct / 100);
      var insuranceAmount = gross * (insurancePct / 100);
      var netMonthly = gross - taxAmount - insuranceAmount - other + bonus;
      if (netMonthly < 0) return { error: 'errImpossible' };
      return {
        gross: gross,
        taxAmount: taxAmount,
        insuranceAmount: insuranceAmount,
        other: other,
        bonus: bonus,
        netMonthly: netMonthly,
        netYearly: netMonthly * 12
      };
    },

    calcConstruction: function (area, pricePerM2, extraPct) {
      if (!isValidNum(area) || area <= 0 || !isValidNum(pricePerM2) || pricePerM2 <= 0) return { error: 'errEmpty' };
      if (!isValidNum(extraPct) || extraPct < 0) return { error: 'errNegative' };
      var base = area * pricePerM2;
      var extras = base * (extraPct / 100);
      var total = base + extras;
      return {
        base: base,
        structure: base * 0.55,
        finishing: base * 0.45,
        extras: extras,
        total: total,
        costPerM2: total / area
      };
    },

    calcBMI: function (weight, heightCm, age) {
      if (!isValidNum(weight) || weight <= 0 || !isValidNum(heightCm) || heightCm <= 0) return { error: 'errEmpty' };
      if (age !== undefined && (!isValidNum(age) || age <= 0 || age > 120)) return { error: 'errImpossible' };
      var h = heightCm / 100;
      var bmi = weight / (h * h);
      if (!isFinite(bmi)) return { error: 'errImpossible' };
      var cat = bmi < 18.5 ? 'underweight' : bmi < 25 ? 'normal' : bmi < 30 ? 'overweight' : 'obese';
      return {
        bmi: bmi,
        category: cat,
        idealMin: 18.5 * h * h,
        idealMax: 24.9 * h * h
      };
    },

    calcCalories: function (age, gender, weight, heightCm, activity, goal) {
      if (!isValidNum(age) || age <= 0 || !isValidNum(weight) || weight <= 0 || !isValidNum(heightCm) || heightCm <= 0) {
        return { error: 'errEmpty' };
      }
      var bmr = gender === 'male'
        ? 10 * weight + 6.25 * heightCm - 5 * age + 5
        : 10 * weight + 6.25 * heightCm - 5 * age - 161;
      var tdee = bmr * activity;
      var target = goal === 'lose' ? tdee - 500 : goal === 'gain' ? tdee + 300 : tdee;
      if (target < 800) target = Math.max(800, tdee * 0.75);
      return {
        bmr: bmr,
        tdee: tdee,
        target: target,
        proteinG: (target * 0.3) / 4,
        carbsG: (target * 0.4) / 4,
        fatG: (target * 0.3) / 9
      };
    },

    calcAge: function (birthStr, refDate) {
      if (!birthStr) return { error: 'errEmpty' };
      var parts = birthStr.split('-');
      if (parts.length !== 3) return { error: 'errEmpty' };
      var bYear = parseInt(parts[0], 10);
      var bMonth = parseInt(parts[1], 10) - 1;
      var bDay = parseInt(parts[2], 10);
      var birth = new Date(bYear, bMonth, bDay);
      var now = refDate ? new Date(refDate) : new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (isNaN(birth.getTime()) || birth > today) return { error: 'errImpossible' };

      var years = today.getFullYear() - birth.getFullYear();
      var months = today.getMonth() - birth.getMonth();
      var days = today.getDate() - birth.getDate();

      if (days < 0) {
        months -= 1;
        var prevMonthDays = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
        days += prevMonthDays;
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }

      var diffMs = today.getTime() - birth.getTime();
      var totalDays = Math.floor(diffMs / 86400000);
      var totalHours = totalDays * 24;
      var totalMinutes = totalHours * 60;

      var nextBday = new Date(today.getFullYear(), bMonth, bDay);
      if (nextBday <= today) {
        nextBday = new Date(today.getFullYear() + 1, bMonth, bDay);
      }
      var nextBirthdayDays = Math.round((nextBday.getTime() - today.getTime()) / 86400000);
      if (today.getMonth() === bMonth && today.getDate() === bDay) nextBirthdayDays = 0;

      // Approximate Hijri conversion (Kuwaiti/Tabular civil algorithm)
      var hijri = MathEngine.gregorianToHijri(today.getFullYear(), today.getMonth() + 1, today.getDate());
      var birthHijri = MathEngine.gregorianToHijri(bYear, bMonth + 1, bDay);

      return {
        years: years,
        months: months,
        days: days,
        totalDays: totalDays,
        totalHours: totalHours,
        totalMinutes: totalMinutes,
        nextBirthdayDays: nextBirthdayDays,
        dayOfWeek: birth.getDay(),
        birthHijri: birthHijri,
        todayHijri: hijri
      };
    },

    gregorianToHijri: function (y, m, d) {
      var jd = Math.floor((1461 * (y + 4800 + Math.floor((m - 14) / 12))) / 4)
        + Math.floor((367 * (m - 2 - 12 * Math.floor((m - 14) / 12))) / 12)
        - Math.floor((3 * Math.floor((y + 4900 + Math.floor((m - 14) / 12)) / 100)) / 4)
        + d - 32075;
      var l = jd - 1948440 + 10632;
      var n = Math.floor((l - 1) / 10631);
      l = l - 10631 * n + 354;
      var j = (Math.floor((10985 - l) / 5316)) * (Math.floor((50 * l) / 17719))
        + (Math.floor(l / 5670)) * (Math.floor((43 * l) / 15238));
      l = l - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50))
        - (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;
      var hMonth = Math.floor((24 * l) / 709);
      var hDay = l - Math.floor((709 * hMonth) / 24);
      var hYear = 30 * n + j - 30;
      return { year: hYear, month: hMonth, day: hDay };
    },

    calcPregnancy: function (lmpStr, refDate) {
      if (!lmpStr) return { error: 'errEmpty' };
      var parts = lmpStr.split('-');
      if (parts.length !== 3) return { error: 'errEmpty' };
      var lmp = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      var now = refDate ? new Date(refDate) : new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (isNaN(lmp.getTime()) || lmp > today) return { error: 'errImpossible' };

      var dueDate = new Date(lmp.getTime() + 280 * 86400000);
      var daysElapsed = Math.floor((today.getTime() - lmp.getTime()) / 86400000);
      if (daysElapsed > 300) return { error: 'errImpossible' };

      var currentWeek = Math.floor(daysElapsed / 7);
      var extraDays = daysElapsed % 7;
      var trimester = currentWeek <= 13 ? 1 : currentWeek <= 27 ? 2 : 3;
      var weeksRemaining = Math.max(0, 40 - currentWeek);

      return {
        dueDate: dueDate,
        daysElapsed: daysElapsed,
        currentWeek: currentWeek,
        extraDays: extraDays,
        trimester: trimester,
        weeksRemaining: weeksRemaining
      };
    },

    calcWater: function (weight, activity, climate) {
      if (!isValidNum(weight) || weight <= 0) return { error: 'errEmpty' };
      var base = weight * 0.033;
      var actAdd = activity === 'medium' ? 0.5 : activity === 'high' ? 1.0 : 0;
      var cliAdd = climate === 'hot' ? 0.5 : climate === 'cold' ? -0.3 : 0;
      var liters = Math.max(0.5, base + actAdd + cliAdd);
      var glasses = liters / 0.25;
      return { liters: liters, glasses: glasses, base: base, actAdd: actAdd, cliAdd: cliAdd };
    },

    calcBac: function (rows) {
      if (!rows || !rows.length) return { error: 'errEmpty' };
      var weightedSum = 0;
      var totalCoeff = 0;
      for (var i = 0; i < rows.length; i++) {
        var g = Number(rows[i].grade);
        var c = Number(rows[i].coeff);
        if (!isValidNum(g) || g < 0 || g > 20 || !isValidNum(c) || c <= 0) {
          return { error: 'errImpossible' };
        }
        weightedSum += g * c;
        totalCoeff += c;
      }
      if (totalCoeff <= 0) return { error: 'errImpossible' };
      var avg = weightedSum / totalCoeff;
      var mention = avg < 10 ? 'fail' : avg < 12 ? 'passable' : avg < 14 ? 'assez_bien' : avg < 16 ? 'bien' : 'tres_bien';
      return { average: avg, totalCoeff: totalCoeff, weightedSum: weightedSum, mention: mention };
    },

    calcGPA: function (courses) {
      var letterMap = { 'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7, 'C+': 2.3, 'C': 2.0, 'C-': 1.7, 'D+': 1.3, 'D': 1.0, 'F': 0.0 };
      if (!courses || !courses.length) return { error: 'errEmpty' };
      var totalPoints = 0;
      var totalCredits = 0;
      var rows = [];
      for (var i = 0; i < courses.length; i++) {
        var c = courses[i];
        var cr = Number(c.credits);
        if (!isValidNum(cr) || cr <= 0) return { error: 'errImpossible' };
        var gp = 0;
        if (c.system === 'af') {
          var key = String(c.grade).trim().toUpperCase();
          if (!(key in letterMap)) return { error: 'errImpossible' };
          gp = letterMap[key];
        } else if (c.system === '20') {
          var g20 = Number(c.grade);
          if (!isValidNum(g20) || g20 < 0 || g20 > 20) return { error: 'errImpossible' };
          gp = (g20 / 20) * 4;
        } else {
          var g100 = Number(c.grade);
          if (!isValidNum(g100) || g100 < 0 || g100 > 100) return { error: 'errImpossible' };
          gp = (g100 / 100) * 4;
        }
        totalPoints += gp * cr;
        totalCredits += cr;
        rows.push({ name: c.name, grade: c.grade, system: c.system, credits: cr, gp: gp });
      }
      return { gpa: totalPoints / totalCredits, totalCredits: totalCredits, rows: rows };
    },

    calcUnit: function (category, value, from, to) {
      if (!isValidNum(value)) return { error: 'errEmpty' };
      if (category === 'temperature') {
        var c = from === 'C' ? value : from === 'F' ? ((value - 32) * 5) / 9 : value - 273.15;
        var out = to === 'C' ? c : to === 'F' ? (c * 9) / 5 + 32 : c + 273.15;
        var formula = from + ' → ' + to + ': ';
        if (from === 'C' && to === 'F') formula += 'F = C × 9/5 + 32';
        else if (from === 'C' && to === 'K') formula += 'K = C + 273.15';
        else if (from === 'F' && to === 'C') formula += 'C = (F - 32) × 5/9';
        else if (from === 'K' && to === 'C') formula += 'C = K - 273.15';
        else formula += 'Via Celsius (' + c.toFixed(2) + ' °C)';
        return { result: out, formula: formula };
      }

      var factors = {
        length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mile: 1609.344, yard: 0.9144, foot: 0.3048, inch: 0.0254 },
        weight: { kg: 1, g: 0.001, mg: 0.000001, ton: 1000, lb: 0.45359237, oz: 0.0283495231 },
        area: { m2: 1, km2: 1000000, hectare: 10000, acre: 4046.8564224, ft2: 0.09290304 },
        speed: { 'km/h': 1 / 3.6, 'm/s': 1, mph: 0.44704, knot: 0.514444 }
      };
      var map = factors[category];
      if (!map || !map[from] || !map[to]) return { error: 'errImpossible' };
      var ratio = map[from] / map[to];
      return {
        result: value * ratio,
        formula: value + ' ' + from + ' × ' + Number(ratio.toPrecision(6)) + ' = ' + Number((value * ratio).toPrecision(8)) + ' ' + to
      };
    },

    calcElectricity: function (watt, hours, days, pricePerKwh) {
      if (!isValidNum(watt) || watt <= 0 || !isValidNum(hours) || hours < 0 || hours > 24 || !isValidNum(days) || days <= 0 || days > 31 || !isValidNum(pricePerKwh) || pricePerKwh < 0) {
        return { error: 'errImpossible' };
      }
      var kwh = (watt / 1000) * hours * days;
      var monthlyCost = kwh * pricePerKwh;
      return { kwh: kwh, monthlyCost: monthlyCost, yearlyCost: monthlyCost * 12 };
    },

    calcFuel: function (distance, consumption, pricePerLiter) {
      if (!isValidNum(distance) || distance < 0 || !isValidNum(consumption) || consumption <= 0 || !isValidNum(pricePerLiter) || pricePerLiter < 0) {
        return { error: 'errImpossible' };
      }
      var liters = (distance * consumption) / 100;
      var monthlyCost = liters * pricePerLiter;
      return { liters: liters, monthlyCost: monthlyCost, yearlyCost: monthlyCost * 12 };
    },

    calcRetirement: function (years, salary, ratePct, maxPct, endFactor) {
      if (!isValidNum(years) || years < 0 || years > 70 || !isValidNum(salary) || salary <= 0) {
        return { error: 'errImpossible' };
      }
      var rPct = isValidNum(ratePct) ? ratePct : 2.5;
      var mPct = isValidNum(maxPct) ? maxPct : 80;
      if (rPct < 0 || rPct > 25 || mPct <= 0 || mPct > 100) {
        return { error: 'errImpossible' };
      }
      var rf = rPct / 100;
      var mf = mPct / 100;
      var ef = typeof endFactor === 'number' && isValidNum(endFactor) ? endFactor : 0.5;
      var endBenefit = salary * years * ef;
      var pension = Math.min(salary * mf, salary * years * rf);
      return { endBenefit: endBenefit, pension: pension, replacementPct: (pension / salary) * 100 };
    },

    calcRetirementTiered: function (ruleId, years, salary, endFactor) {
      if (!isValidNum(years) || years < 0 || years > 70 || !isValidNum(salary) || salary <= 0) {
        return { error: 'errImpossible' };
      }
      var ef = typeof endFactor === 'number' && isValidNum(endFactor) ? endFactor : 0.5;
      var pct = 0;
      if (ruleId === 'morocco_cnss') {
        // CNSS: 50% at 9 years (3,240 days) + 1% per additional 216 days (~0.6 yrs), max 70%
        if (years <= 0) pct = 0;
        else if (years < 9) pct = (years / 9) * 50;
        else pct = Math.min(70, 50 + ((years - 9) * 365 / 216));
      } else if (ruleId === 'tunisia_cnss') {
        // Tunisia CNSS: 40% for first 10 yrs + 2%/yr (0.5%/quarter) above 10 yrs, max 80%
        if (years <= 10) pct = years * 4;
        else pct = Math.min(80, 40 + (years - 10) * 2);
      } else if (ruleId === 'tunisia_cnrps') {
        // Tunisia CNRPS: 2%/yr (1-10), 3%/yr (11-20), 2%/yr (>20), max 90%
        var y1 = Math.min(years, 10);
        var y2 = Math.max(0, Math.min(years - 10, 10));
        var y3 = Math.max(0, years - 20);
        pct = Math.min(90, y1 * 2 + y2 * 3 + y3 * 2);
      } else if (ruleId === 'spain') {
        // Spain Seguridad Social: 50% at 15 yrs + ~2.27%/yr (to 100% at 37 yrs)
        if (years < 15) pct = (years / 15) * 50;
        else pct = Math.min(100, 50 + (years - 15) * (50 / 22));
      } else if (ruleId === 'brazil') {
        // Brazil INSS: 60% baseline at 20 yrs + 2%/yr exceeding 20 yrs, max 100%
        if (years < 20) pct = (years / 20) * 60;
        else pct = Math.min(100, 60 + (years - 20) * 2);
      } else {
        return MathEngine.calcRetirement(years, salary, 2.5, 80, ef);
      }
      var pension = salary * (pct / 100);
      return {
        endBenefit: salary * years * ef,
        pension: pension,
        replacementPct: pct
      };
    },

    // --- 4 New Calculators Math Engine ---
    gregorianToHijriExact: function (y, m, d) {
      if (!isValidNum(y) || !isValidNum(m) || !isValidNum(d) || m < 1 || m > 12 || d < 1 || d > 31) {
        return { error: 'dcInvalidGreg' };
      }
      var utcMs = Date.UTC(y, m - 1, d);
      var dt = new Date(utcMs);
      if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
        return { error: 'dcInvalidGreg' };
      }
      var hYear, hMonth, hDay;
      try {
        var fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
          timeZone: 'UTC',
          year: 'numeric',
          month: 'numeric',
          day: 'numeric'
        });
        var parts = fmt.formatToParts(dt);
        parts.forEach(function (p) {
          if (p.type === 'year') hYear = parseInt(p.value, 10);
          else if (p.type === 'month') hMonth = parseInt(p.value, 10);
          else if (p.type === 'day') hDay = parseInt(p.value, 10);
        });
      } catch (e) {}
      if (!isValidNum(hYear) || !isValidNum(hMonth) || !isValidNum(hDay)) {
        var fb = MathEngine.gregorianToHijri(y, m, d);
        hYear = fb.year;
        hMonth = fb.month;
        hDay = fb.day;
      }
      return {
        year: hYear,
        month: hMonth,
        day: hDay,
        gregYear: y,
        gregMonth: m,
        gregDay: d,
        dayOfWeek: dt.getUTCDay(),
        utcMs: utcMs
      };
    },

    hijriToGregorian: function (hy, hm, hd) {
      hy = parseInt(hy, 10);
      hm = parseInt(hm, 10);
      hd = parseInt(hd, 10);
      if (!isValidNum(hy) || hy < 1 || hy > 2000 || !isValidNum(hm) || hm < 1 || hm > 12 || !isValidNum(hd) || hd < 1 || hd > 30) {
        return { error: 'dcInvalidHijri' };
      }
      var epochMs = Date.UTC(622, 6, 16);
      var approxDays = Math.round((hy - 1) * 354.36667 + (hm - 1) * 29.53059 + (hd - 1));
      var curMs = epochMs + approxDays * 86400000;

      function cmp(c) {
        if (c.year !== hy) return c.year - hy;
        if (c.month !== hm) return c.month - hm;
        return c.day - hd;
      }

      var curDate = new Date(curMs);
      var curH = MathEngine.gregorianToHijriExact(curDate.getUTCFullYear(), curDate.getUTCMonth() + 1, curDate.getUTCDate());
      for (var step = 0; step < 80; step++) {
        if (curH.error) break;
        var diffApprox = (hy - curH.year) * 354 + (hm - curH.month) * 29 + (hd - curH.day);
        if (diffApprox === 0) {
          return {
            year: curDate.getUTCFullYear(),
            month: curDate.getUTCMonth() + 1,
            day: curDate.getUTCDate(),
            dayOfWeek: curDate.getUTCDay(),
            utcMs: curMs,
            hijri: { year: curH.year, month: curH.month, day: curH.day },
            clampedTo29: false
          };
        }
        var jump = Math.abs(diffApprox) > 3 ? Math.round(diffApprox * 0.9) : (diffApprox > 0 ? 1 : -1);
        if (jump === 0) jump = diffApprox > 0 ? 1 : -1;
        curMs += jump * 86400000;
        curDate = new Date(curMs);
        curH = MathEngine.gregorianToHijriExact(curDate.getUTCFullYear(), curDate.getUTCMonth() + 1, curDate.getUTCDate());
        if (cmp(curH) === 0) {
          return {
            year: curDate.getUTCFullYear(),
            month: curDate.getUTCMonth() + 1,
            day: curDate.getUTCDate(),
            dayOfWeek: curDate.getUTCDay(),
            utcMs: curMs,
            hijri: { year: curH.year, month: curH.month, day: curH.day },
            clampedTo29: false
          };
        }
      }

      // If day 30 was requested for a 29-day Hijri month, fall back cleanly to day 29
      if (hd === 30) {
        var res29 = MathEngine.hijriToGregorian(hy, hm, 29);
        if (!res29.error) {
          res29.clampedTo29 = true;
          return res29;
        }
      }
      return { error: 'dcInvalidHijri' };
    },

    calcDateDiffDays: function (utcMsTarget, refDate) {
      var now = refDate ? new Date(refDate) : new Date();
      var todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      return Math.round((utcMsTarget - todayUtc) / 86400000);
    },

    calcVAT: function (amount, ratePct, mode) {
      if (!isValidNum(amount) || amount < 0) return { error: 'errNegative' };
      if (amount === 0) return { error: 'errEmpty' };
      if (!isValidNum(ratePct) || ratePct < 0 || ratePct > 100) return { error: 'errImpossible' };
      var r = ratePct / 100;
      if (mode === 'remove') {
        var total = amount;
        var net = total / (1 + r);
        var vat = total - net;
        return { net: net, vat: vat, total: total, ratePct: ratePct };
      }
      var netAdd = amount;
      var vatAdd = netAdd * r;
      var totalAdd = netAdd + vatAdd;
      return { net: netAdd, vat: vatAdd, total: totalAdd, ratePct: ratePct };
    },

    calcDiscount: function (originalPrice, discountPct) {
      if (!isValidNum(originalPrice) || originalPrice <= 0) return { error: 'errEmpty' };
      if (!isValidNum(discountPct) || discountPct < 0 || discountPct > 100) return { error: 'errImpossible' };
      var savings = originalPrice * (discountPct / 100);
      var finalPrice = originalPrice - savings;
      return {
        originalPrice: originalPrice,
        discountPct: discountPct,
        savings: savings,
        finalPrice: finalPrice,
        paidPct: 100 - discountPct
      };
    },

    calcProfitMargin: function (costPrice, sellingPrice) {
      if (!isValidNum(costPrice) || costPrice <= 0 || !isValidNum(sellingPrice) || sellingPrice <= 0) {
        return { error: 'errEmpty' };
      }
      var profit = sellingPrice - costPrice;
      var marginPct = (profit / sellingPrice) * 100;
      var markupPct = (profit / costPrice) * 100;
      return {
        costPrice: costPrice,
        sellingPrice: sellingPrice,
        profit: profit,
        marginPct: marginPct,
        markupPct: markupPct
      };
    },

    calcOvulation: function (lmpStr, cycleLength) {
      if (!lmpStr) return { error: 'errEmpty' };
      var parts = lmpStr.split('-');
      if (parts.length !== 3) return { error: 'errEmpty' };
      var y = parseInt(parts[0], 10);
      var m = parseInt(parts[1], 10);
      var d = parseInt(parts[2], 10);
      var lmpMs = Date.UTC(y, m - 1, d);
      var lmpDt = new Date(lmpMs);
      if (isNaN(lmpDt.getTime()) || lmpDt.getUTCFullYear() !== y || lmpDt.getUTCMonth() !== m - 1 || lmpDt.getUTCDate() !== d) {
        return { error: 'errEmpty' };
      }
      var cyc = Math.round(Number(cycleLength));
      if (!isValidNum(cyc) || cyc < 21 || cyc > 35) return { error: 'ovInvalidCycle' };

      var ovulationOffset = cyc - 14;
      var ovulationMs = lmpMs + ovulationOffset * 86400000;
      var fertileStartMs = ovulationMs - 4 * 86400000; // 5-day inclusive fertile window: [Ov-4 .. Ov]
      var fertileEndMs = ovulationMs;
      var nextPeriodMs = lmpMs + cyc * 86400000;
      var periodEndMs = lmpMs + 4 * 86400000;

      return {
        lmpMs: lmpMs,
        periodEndMs: periodEndMs,
        cycleLength: cyc,
        ovulationDayIndex: ovulationOffset + 1,
        ovulationMs: ovulationMs,
        fertileStartMs: fertileStartMs,
        fertileEndMs: fertileEndMs,
        nextPeriodMs: nextPeriodMs
      };
    },

    evalScientific: function (rawExpr, angleMode) {
      var mode = angleMode === 'RAD' ? 'RAD' : 'DEG';
      var str = String(rawExpr == null ? '' : rawExpr).trim();
      if (!str) return { error: 'sciErrSyntax' };

      // Normalize display symbols to canonical math tokens
      str = str
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/[−–—]/g, '-')
        .replace(/sin⁻¹/g, 'asin')
        .replace(/cos⁻¹/g, 'acos')
        .replace(/tan⁻¹/g, 'atan')
        .replace(/π/g, 'pi')
        .replace(/√/g, 'sqrt')
        .replace(/∛/g, 'cbrt')
        .replace(/²/g, '^2')
        .replace(/³/g, '^3');

      // Check parentheses balance and auto-close unclosed opening parens at end
      var balance = 0;
      for (var bi = 0; bi < str.length; bi++) {
        if (str.charAt(bi) === '(') balance++;
        else if (str.charAt(bi) === ')') {
          balance--;
          if (balance < 0) return { error: 'sciErrSyntax' };
        }
      }
      while (balance > 0) {
        str += ')';
        balance--;
      }

      // Tokenize
      var tokens = [];
      var idx = 0;
      var len = str.length;
      var funcs = ['asin', 'acos', 'atan', 'sqrt', 'cbrt', 'sin', 'cos', 'tan', 'log', 'abs', 'ln'];

      while (idx < len) {
        var ch = str.charAt(idx);
        if (ch === ' ' || ch === '\t' || ch === '\n') {
          idx++;
          continue;
        }

        // Number literal (with optional scientific exponent)
        var rest = str.slice(idx);
        var numMatch = rest.match(/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/);
        if (numMatch) {
          var numVal = Number(numMatch[0]);
          if (!isFinite(numVal)) return { error: 'sciErrDomain' };
          tokens.push({ type: 'num', value: numVal });
          idx += numMatch[0].length;
          continue;
        }

        // Functions (case-insensitive match)
        var lowerRest = rest.toLowerCase();
        var matchedFn = null;
        for (var fi = 0; fi < funcs.length; fi++) {
          var fname = funcs[fi];
          if (lowerRest.indexOf(fname) === 0) {
            var nextCh = lowerRest.charAt(fname.length);
            if (!nextCh || !/[a-z]/.test(nextCh)) {
              matchedFn = fname;
              break;
            }
          }
        }
        if (matchedFn) {
          tokens.push({ type: 'fn', value: matchedFn });
          idx += matchedFn.length;
          continue;
        }

        // Constants pi and e (not dangling uppercase E)
        if (lowerRest.indexOf('pi') === 0 && (!lowerRest.charAt(2) || !/[a-z]/.test(lowerRest.charAt(2)))) {
          tokens.push({ type: 'const', value: Math.PI });
          idx += 2;
          continue;
        }
        if (ch === 'e' && (!lowerRest.charAt(1) || !/[a-z]/.test(lowerRest.charAt(1)))) {
          tokens.push({ type: 'const', value: Math.E });
          idx += 1;
          continue;
        }

        if ('+-*/^!%()'.indexOf(ch) !== -1) {
          if (ch === '(') tokens.push({ type: 'lparen', value: ch });
          else if (ch === ')') tokens.push({ type: 'rparen', value: ch });
          else if (ch === '!') tokens.push({ type: 'bang', value: ch });
          else if (ch === '%') tokens.push({ type: 'pct', value: ch });
          else tokens.push({ type: 'op', value: ch });
          idx++;
          continue;
        }

        return { error: 'sciErrSyntax' };
      }

      if (!tokens.length) return { error: 'sciErrSyntax' };

      // Insert implicit multiplication where natural
      var normTokens = [];
      for (var ti = 0; ti < tokens.length; ti++) {
        var cur = tokens[ti];
        if (normTokens.length > 0) {
          var prev = normTokens[normTokens.length - 1];
          var prevEndsVal = prev.type === 'num' || prev.type === 'const' || prev.type === 'rparen' || prev.type === 'bang' || prev.type === 'pct';
          var curStartsGroupOrConst = cur.type === 'lparen' || cur.type === 'const' || cur.type === 'fn';
          var prevNonNumEndsVal = prev.type === 'const' || prev.type === 'rparen' || prev.type === 'bang' || prev.type === 'pct';
          if ((prevEndsVal && curStartsGroupOrConst) || (prevNonNumEndsVal && cur.type === 'num')) {
            normTokens.push({ type: 'op', value: '*' });
          }
        }
        normTokens.push(cur);
      }

      var pos = 0;
      function peek() { return normTokens[pos] || null; }
      function consume() { return normTokens[pos++]; }

      function SciError(kind) {
        this.kind = kind;
      }

      function parseExpr() {
        var left = parseTerm();
        while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
          var op = consume().value;
          var right = parseTerm();
          left = op === '+' ? left + right : left - right;
        }
        return left;
      }

      function parseTerm() {
        var left = parseUnary();
        while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
          var op = consume().value;
          var right = parseUnary();
          if (op === '/') {
            if (Math.abs(right) === 0) throw new SciError('sciErrDomain');
            left = left / right;
          } else {
            left = left * right;
          }
        }
        return left;
      }

      function parseUnary() {
        if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
          var op = consume().value;
          var val = parseUnary();
          return op === '-' ? -val : val;
        }
        return parsePower();
      }

      function parsePower() {
        var base = parsePostfix();
        if (peek() && peek().type === 'op' && peek().value === '^') {
          consume();
          var exp = parseUnary();
          var res = Math.pow(base, exp);
          if (!isFinite(res) || isNaN(res)) throw new SciError('sciErrDomain');
          return res;
        }
        return base;
      }

      function parsePostfix() {
        var val = parsePrimary();
        while (peek() && (peek().type === 'bang' || peek().type === 'pct')) {
          var tok = consume();
          if (tok.type === 'pct') {
            val = val / 100;
          } else {
            var rounded = Math.round(val);
            if (val < 0 || Math.abs(val - rounded) > 1e-11 || rounded > 170) {
              throw new SciError('sciErrDomain');
            }
            var fact = 1;
            for (var k = 2; k <= rounded; k++) fact *= k;
            if (!isFinite(fact)) throw new SciError('sciErrDomain');
            val = fact;
          }
        }
        return val;
      }

      function parsePrimary() {
        var tok = peek();
        if (!tok) throw new SciError('sciErrSyntax');

        if (tok.type === 'num' || tok.type === 'const') {
          consume();
          return tok.value;
        }

        if (tok.type === 'lparen') {
          consume();
          var inner = parseExpr();
          var closeTok = peek();
          if (!closeTok || closeTok.type !== 'rparen') throw new SciError('sciErrSyntax');
          consume();
          return inner;
        }

        if (tok.type === 'fn') {
          var fn = consume().value;
          var nextTok = peek();
          if (!nextTok || nextTok.type !== 'lparen') throw new SciError('sciErrSyntax');
          consume();
          var arg = parseExpr();
          var closeFn = peek();
          if (!closeFn || closeFn.type !== 'rparen') throw new SciError('sciErrSyntax');
          consume();

          var toRad = mode === 'RAD' ? 1 : Math.PI / 180;
          var fromRad = mode === 'RAD' ? 1 : 180 / Math.PI;

          if (fn === 'sin') return Math.sin(arg * toRad);
          if (fn === 'cos') return Math.cos(arg * toRad);
          if (fn === 'tan') {
            var rad = arg * toRad;
            if (Math.abs(Math.cos(rad)) < 1e-12) throw new SciError('sciErrDomain');
            return Math.tan(rad);
          }
          if (fn === 'asin') {
            if (arg < -1 || arg > 1) throw new SciError('sciErrDomain');
            return Math.asin(arg) * fromRad;
          }
          if (fn === 'acos') {
            if (arg < -1 || arg > 1) throw new SciError('sciErrDomain');
            return Math.acos(arg) * fromRad;
          }
          if (fn === 'atan') return Math.atan(arg) * fromRad;
          if (fn === 'log') {
            if (arg <= 0) throw new SciError('sciErrDomain');
            return Math.log(arg) / Math.LN10;
          }
          if (fn === 'ln') {
            if (arg <= 0) throw new SciError('sciErrDomain');
            return Math.log(arg);
          }
          if (fn === 'sqrt') {
            if (arg < 0) throw new SciError('sciErrDomain');
            return Math.sqrt(arg);
          }
          if (fn === 'cbrt') {
            return arg < 0 ? -Math.pow(-arg, 1 / 3) : Math.pow(arg, 1 / 3);
          }
          if (fn === 'abs') return Math.abs(arg);
        }

        throw new SciError('sciErrSyntax');
      }

      try {
        var rawResult = parseExpr();
        if (pos < normTokens.length) throw new SciError('sciErrSyntax');
        if (!isFinite(rawResult) || isNaN(rawResult)) throw new SciError('sciErrDomain');

        var cleaned = Math.abs(rawResult) < 1e-13 ? 0 : Number(rawResult.toPrecision(12));
        if (Math.abs(cleaned) < 1e-13) cleaned = 0;

        var formatted;
        if (cleaned === 0) {
          formatted = '0';
        } else if (Math.abs(cleaned) >= 1e12 || Math.abs(cleaned) < 1e-9) {
          formatted = cleaned.toExponential(8).replace(/\.?0+e/, 'e');
        } else {
          formatted = String(cleaned);
        }

        return {
          value: cleaned,
          formatted: formatted,
          angleMode: mode
        };
      } catch (err) {
        return { error: (err && err.kind) ? err.kind : 'sciErrSyntax' };
      }
    }
  };

  global.HasibaMath = MathEngine;

  // DOM Page Controllers
  function el(id) { return document.getElementById(id); }
  function numVal(id) {
    var input = el(id);
    if (!input || input.value === '') return NaN;
    return parseFloat(input.value);
  }

  var Pages = {
    'loan-calculator': function () {
      function run() {
        Hasiba.clearError();
        var amount = numVal('loan-amount');
        var dp = el('loan-down').value === '' ? 0 : numVal('loan-down');
        var rate = numVal('loan-rate');
        var dur = numVal('loan-duration');
        var unit = el('loan-unit').value;
        var res = MathEngine.calcLoan(amount, dp, rate, dur, unit);
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('res-monthly').textContent = Hasiba.formatMoney(res.monthlyPayment, c);
        el('res-total').textContent = Hasiba.formatMoney(res.totalPayment, c);
        el('res-interest').textContent = Hasiba.formatMoney(res.totalInterest, c);
        el('res-principal').textContent = Hasiba.formatMoney(res.principal, c);
        Hasiba.setCopyText(el('res-monthly').textContent + ' | ' + el('res-total').textContent);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawPieChart(el('chart-pie'), [
          { label: HasibaI18n.lbl('principal'), value: res.principal, color: tc.teal },
          { label: HasibaI18n.lbl('totalInterest'), value: res.totalInterest, color: tc.gold }
        ]);

        // Sample balance checkpoints for Bar chart
        var step = Math.max(1, Math.floor(res.schedule.length / 8));
        var bLabels = [];
        var bVals = [];
        for (var i = 0; i < res.schedule.length; i += step) {
          bLabels.push('M' + res.schedule[i].month);
          bVals.push(res.schedule[i].balance);
        }
        HasibaCharts.drawBarChart(el('chart-bar'), bLabels, bVals, tc.teal);

        var tbody = el('amort-body');
        tbody.innerHTML = res.schedule.map(function (row) {
          return '<tr><td class="tabular">' + row.month + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(row.payment, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(row.principal, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(row.interest, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(row.balance, c) + '</td></tr>';
        }).join('');
      }
      ['loan-amount', 'loan-down', 'loan-rate', 'loan-duration', 'loan-unit'].forEach(function (id) {
        el(id).addEventListener('input', run);
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('loan-amount').value = 1000000;
        el('loan-down').value = 0;
        el('loan-rate').value = 5;
        el('loan-duration').value = 5;
        el('loan-unit').value = 'years';
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'zakat-calculator': function () {
      function run() {
        Hasiba.clearError();
        var cash = el('z-cash').value === '' ? 0 : numVal('z-cash');
        var gold = el('z-gold').value === '' ? 0 : numVal('z-gold');
        var silver = el('z-silver').value === '' ? 0 : numVal('z-silver');
        var trade = el('z-trade').value === '' ? 0 : numVal('z-trade');
        var debts = el('z-debts').value === '' ? 0 : numVal('z-debts');
        var madhab = el('z-madhab').value;
        var gPrice = numVal('z-gold-price');
        var sPrice = numVal('z-silver-price');
        var res = MathEngine.calcZakat(cash, gold, silver, trade, debts, madhab, gPrice, sPrice);
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('res-zakat').textContent = Hasiba.formatMoney(res.zakatDue, c);
        el('res-wealth').textContent = Hasiba.formatMoney(res.totalWealth, c);
        el('res-nisab').textContent = Hasiba.formatMoney(res.nisab, c);
        el('res-status').textContent = res.eligible
          ? HasibaI18n.lbl('zakatEligible')
          : HasibaI18n.lbl('zakatNotEligible');

        Hasiba.setCopyText(HasibaI18n.lbl('copyZakatPrefix') + el('res-zakat').textContent);

        el('zakat-breakdown').innerHTML = [
          [HasibaI18n.lbl('zakatCash'), cash],
          [HasibaI18n.lbl('zakatGold'), gold],
          [HasibaI18n.lbl('zakatSilver'), silver],
          [HasibaI18n.lbl('zakatTrade'), trade],
          [HasibaI18n.lbl('zDebtsRow'), -debts],
          [HasibaI18n.lbl('zNetRow'), res.totalWealth]
        ].map(function (r) {
          return '<tr><td>' + r[0] + '</td><td class="tabular">' + Hasiba.formatMoney(r[1], c) + '</td></tr>';
        }).join('');

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawPieChart(el('chart-zakat'), [
          { label: HasibaI18n.lbl('zCashLbl'), value: cash, color: tc.teal },
          { label: HasibaI18n.lbl('zGoldLbl'), value: gold, color: tc.gold },
          { label: HasibaI18n.lbl('zSilverLbl'), value: silver, color: tc.slate },
          { label: HasibaI18n.lbl('zTradeLbl'), value: trade, color: tc.blue }
        ]);
      }
      ['z-cash', 'z-gold', 'z-silver', 'z-trade', 'z-debts', 'z-madhab', 'z-gold-price', 'z-silver-price'].forEach(function (id) {
        el(id).addEventListener('input', run);
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('z-cash').value = 50000; el('z-gold').value = 15000; el('z-silver').value = 0;
        el('z-trade').value = 20000; el('z-debts').value = 5000;
        el('z-madhab').value = 'others'; el('z-gold-price').value = 85; el('z-silver-price').value = 1.05;
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'inheritance-calculator': function () {
      function getHeirName(key) {
        var map = {
          husband: 'heirHusband',
          wife: 'heirWife',
          father: 'heirFather',
          mother: 'heirMother',
          sons: 'heirSons',
          daughters: 'heirDaughters',
          remainder_expert: 'heirRemExpert'
        };
        return map[key] ? HasibaI18n.lbl(map[key]) : key;
      }
      function translateNote(note) {
        if (!note) return '';
        if (note.indexOf('Custom / Civil Law Spouse Share') === 0) {
          return HasibaI18n.lbl('inhNoteCivilSpouse') + note.replace('Custom / Civil Law Spouse Share', '');
        }
        var exact = {
          'Equal Child Share (Civil Mode)': 'inhNoteCivilChild',
          'Equal Parent Remainder': 'inhNoteCivilParent',
          'Remaining estate per local civil law / will': 'inhNoteCivilRem',
          '1/2 (لا يوجد فرع وارث)': 'inhNoteHNoKid',
          '1/4 (لا يوجد فرع وارث)': 'inhNoteWNoKid',
          'الباقي يُراجع فيه عالم شرعي (ذوو الأرحام/العصبة)': 'inhNoteRemExpert',
          '1/4 لوجود الفرع الوارث': 'inhNoteHKid',
          '1/8 لوجود الفرع الوارث': 'inhNoteWKid',
          'ثلث الباقي (المسألة العمرية)': 'inhNoteMUmariyah',
          'الباقي تعصيباً': 'inhNoteFRem',
          '1/6 لوجود الفرع الوارث': 'inhNoteMKid',
          '1/3 لعدم وجود الفرع الوارث': 'inhNoteMNoKid',
          '1/6 فرضاً للأب': 'inhNoteFSixth',
          'قسمة متساوية 1:1 (قانون المساواة / تونس)': 'inhNoteTunisia',
          '1/6 فرضاً لوجود الابن': 'inhNoteFSon',
          'تعصيباً للذكر مثل حظ الأنثيين': 'inhNoteSon2to1',
          'الباقي تعصيباً بالتساوي': 'inhNoteSonEq',
          'تعصيباً مع الابن (للذكر مثل حظ الأنثيين)': 'inhNoteDau2to1',
          '1/2 فرضاً (بنت واحدة)': 'inhNoteDau1',
          '2/3 فرضاً (بنتان فأكثر)': 'inhNoteDau2',
          '1/6 مع العول': 'inhNoteFAwl',
          '1/6 فرضاً + الباقي تعصيباً': 'inhNoteFSixthRem',
          '1/6 فرضاً': 'inhNoteFSixth',
          '1/3 فرضاً + الباقي رداً': 'inhNoteMThirdRadd',
          'التركة كاملة فرضاً ورداً': 'inhNoteMAll'
        };
        if (exact[note]) return HasibaI18n.lbl(exact[note]);
        var out = note;
        var hasAwl = out.indexOf(' (مع العول)') !== -1;
        var hasRadd = out.indexOf(' + الرد') !== -1;
        if (hasAwl) out = out.replace(' (مع العول)', '');
        if (hasRadd) out = out.replace(' + الرد', '');
        if (exact[out]) out = HasibaI18n.lbl(exact[out]);
        if (hasAwl) out += HasibaI18n.lbl('inhNoteAwl');
        if (hasRadd) out += HasibaI18n.lbl('inhNoteRadd');
        return out;
      }
      function syncModeUI() {
        var mode = el('inh-mode').value;
        var wrap = el('inh-other-wrap');
        if (wrap) wrap.style.display = mode === 'other' ? 'flex' : 'none';
      }
      function run() {
        Hasiba.clearError();
        syncModeUI();
        var estate = numVal('inh-estate');
        var mode = el('inh-mode').value;
        var otherSp = el('inh-other-spouse') ? numVal('inh-other-spouse') : 50;
        var spouse = el('inh-spouse').value;
        var sons = parseInt(el('inh-sons').value || '0', 10);
        var daughters = parseInt(el('inh-daughters').value || '0', 10);
        var father = el('inh-father').value === 'yes';
        var mother = el('inh-mother').value === 'yes';

        var res = MathEngine.calcInheritance(estate, spouse, sons, daughters, father, mother, mode, otherSp);
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('inh-expert-msg').style.display = res.consultExpert ? 'block' : 'none';

        if (!res.shares.length) {
          el('res-estate').textContent = Hasiba.formatMoney(estate, c);
          el('inh-body').innerHTML = '';
          return;
        }

        el('res-estate').textContent = Hasiba.formatMoney(estate, c);
        el('inh-body').innerHTML = res.shares.map(function (s) {
          return '<tr><td>' + getHeirName(s.key) + '</td>' +
            '<td class="tabular">' + s.count + '</td>' +
            '<td class="tabular">' + (s.fraction * 100).toFixed(2) + '%</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(s.amount, c) + '</td>' +
            '<td>' + translateNote(s.note) + '</td></tr>';
        }).join('');

        Hasiba.setCopyText(res.shares.map(function (s) {
          return getHeirName(s.key) + ': ' + (s.fraction * 100).toFixed(2) + '% (' + Hasiba.formatMoney(s.amount, c) + ')';
        }).join('\n'));

        var tc = HasibaCharts.getThemeColors();
        var palette = [tc.teal, tc.gold, tc.blue, tc.emerald, tc.rose, tc.slate];
        HasibaCharts.drawPieChart(el('chart-inh'), res.shares.map(function (s, idx) {
          return { label: getHeirName(s.key), value: s.amount, color: palette[idx % palette.length] };
        }));
      }
      ['inh-estate', 'inh-mode', 'inh-other-spouse', 'inh-spouse', 'inh-sons', 'inh-daughters', 'inh-father', 'inh-mother'].forEach(function (id) {
        if (el(id)) {
          el(id).addEventListener('input', run);
          el(id).addEventListener('change', run);
        }
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('inh-estate').value = 10000000;
        el('inh-mode').value = 'sharia';
        if (el('inh-other-spouse')) el('inh-other-spouse').value = 50;
        el('inh-spouse').value = 'wife';
        el('inh-sons').value = 1;
        el('inh-daughters').value = 1;
        el('inh-father').value = 'no';
        el('inh-mother').value = 'no';
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'gold-calculator': function () {
      function run() {
        Hasiba.clearError();
        var w = numVal('gold-weight');
        var k = parseInt(el('gold-karat').value, 10);
        var p24 = numVal('gold-price24');
        var mk = el('gold-making').value === '' ? 0 : numVal('gold-making');
        var tx = el('gold-tax').value === '' ? 0 : numVal('gold-tax');
        var res = MathEngine.calcGold(w, k, p24, mk, tx);
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('res-total').textContent = Hasiba.formatMoney(res.total, c);
        el('res-ppg').textContent = Hasiba.formatMoney(res.pricePerGram, c);
        el('res-value').textContent = Hasiba.formatMoney(res.goldValue, c);
        el('res-making').textContent = Hasiba.formatMoney(res.making, c);
        el('res-tax').textContent = Hasiba.formatMoney(res.tax, c);
        Hasiba.setCopyText(HasibaI18n.lbl('copyGoldPrefix') + el('res-total').textContent);

        el('gold-karats-body').innerHTML = res.karats.map(function (row) {
          return '<tr><td class="tabular">' + row.karat + 'K</td>' +
            '<td class="tabular">' + row.purity.toFixed(1) + '%</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(row.pricePerGram, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(row.goldValue, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(row.total, c) + '</td></tr>';
        }).join('');

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawPieChart(el('chart-gold'), [
          { label: HasibaI18n.lbl('goldRaw'), value: res.goldValue, color: tc.gold },
          { label: HasibaI18n.lbl('goldMakingAmt'), value: res.making, color: tc.teal },
          { label: HasibaI18n.lbl('goldTaxAmt'), value: res.tax, color: tc.blue }
        ]);
      }
      ['gold-weight', 'gold-karat', 'gold-price24', 'gold-making', 'gold-tax'].forEach(function (id) {
        el(id).addEventListener('input', run);
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('gold-weight').value = 20; el('gold-karat').value = '21'; el('gold-price24').value = 85;
        el('gold-making').value = 8; el('gold-tax').value = 15;
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'currency-converter': function () {
      var STORAGE_RATES = 'hasiba_fx_rates';
      var rates = Object.assign({}, DEFAULT_FX_RATES);
      try {
        var saved = JSON.parse(localStorage.getItem(STORAGE_RATES) || 'null');
        if (saved && typeof saved === 'object') {
          Object.keys(DEFAULT_FX_RATES).forEach(function (k) {
            if (isValidNum(Number(saved[k])) && Number(saved[k]) > 0) rates[k] = Number(saved[k]);
          });
        }
      } catch (e) {}

      function populateSelects() {
        var opts = HasibaI18n.CURRENCIES.map(function (c) {
          return '<option value="' + c + '">' + c + '</option>';
        }).join('');
        el('fx-from').innerHTML = opts;
        el('fx-to').innerHTML = opts;
        el('fx-from').value = 'USD';
        el('fx-to').value = Hasiba.getCurrency() === 'USD' ? 'SAR' : Hasiba.getCurrency();
      }

      function renderRatesTable() {
        el('fx-rates-body').innerHTML = HasibaI18n.CURRENCIES.map(function (code) {
          return '<tr><td><strong>' + code + '</strong></td>' +
            '<td><input type="number" step="any" min="0.0001" class="form-input fx-rate-edit" data-code="' + code + '" value="' + rates[code] + '"' + (code === 'USD' ? ' readonly' : '') + '></td></tr>';
        }).join('');
        document.querySelectorAll('.fx-rate-edit').forEach(function (inp) {
          inp.addEventListener('input', function () {
            var v = parseFloat(inp.value);
            if (isValidNum(v) && v > 0) {
              rates[inp.dataset.code] = v;
              localStorage.setItem(STORAGE_RATES, JSON.stringify(rates));
              run();
            }
          });
        });
      }

      function run() {
        Hasiba.clearError();
        var amt = numVal('fx-amount');
        var from = el('fx-from').value;
        var to = el('fx-to').value;
        var res = MathEngine.calcCurrency(amt, from, to, rates);
        if (res.error) return Hasiba.showError(res.error);

        el('res-fx').textContent = Hasiba.formatMoney(res.result, to);
        el('res-fx-unit').textContent = '1 ' + from + ' = ' + Hasiba.formatNumber(res.unitRate, 4) + ' ' + to;
        el('res-fx-rev').textContent = '1 ' + to + ' = ' + Hasiba.formatNumber(res.reverseRate, 4) + ' ' + from;
        el('res-fx-date').textContent = new Date().toLocaleDateString(Hasiba.getLocale());
        Hasiba.setCopyText(amt + ' ' + from + ' = ' + el('res-fx').textContent);

        var compareCodes = ['USD', 'EUR', 'GBP', 'SAR', 'AED', 'EGP', 'DZD', 'MAD'].slice(0, 6);
        var vals = compareCodes.map(function (c) {
          var r = MathEngine.calcCurrency(amt, from, c, rates);
          return r.error ? 0 : r.result;
        });
        HasibaCharts.drawBarChart(el('chart-fx'), compareCodes, vals, HasibaCharts.getThemeColors().teal);
      }

      populateSelects();
      renderRatesTable();

      el('fx-swap').addEventListener('click', function () {
        var tmp = el('fx-from').value;
        el('fx-from').value = el('fx-to').value;
        el('fx-to').value = tmp;
        run();
      });
      el('fx-reset-rates').addEventListener('click', function () {
        rates = Object.assign({}, DEFAULT_FX_RATES);
        localStorage.removeItem(STORAGE_RATES);
        renderRatesTable();
        run();
      });
      ['fx-amount', 'fx-from', 'fx-to'].forEach(function (id) {
        el(id).addEventListener('input', run);
      });
      el('calc-btn').addEventListener('click', run);
      var lastGlobalCurr = Hasiba.getCurrency();
      Hasiba.onStateChange(function (st) {
        if (st && st.currency && st.currency !== lastGlobalCurr) {
          lastGlobalCurr = st.currency;
          if (el('fx-to') && st.currency !== el('fx-from').value) {
            el('fx-to').value = st.currency;
          }
        }
        run();
      });
      run();
    },

    'percentage-calculator': function () {
      var mode = 1;
      function updateLabels() {
        if (mode === 1) {
          el('pct-lbl-x').textContent = HasibaI18n.lbl('pctLblX1');
          el('pct-lbl-y').textContent = HasibaI18n.lbl('pctLblY1');
        } else if (mode === 2) {
          el('pct-lbl-x').textContent = HasibaI18n.lbl('pctLblX2');
          el('pct-lbl-y').textContent = HasibaI18n.lbl('pctLblY2');
        } else {
          el('pct-lbl-x').textContent = HasibaI18n.lbl('pctLblX3');
          el('pct-lbl-y').textContent = HasibaI18n.lbl('pctLblY3');
        }
      }
      function run() {
        Hasiba.clearError();
        var x = numVal('pct-x');
        var y = numVal('pct-y');
        var res = MathEngine.calcPercentage(mode, x, y);
        if (res.error) return Hasiba.showError(res.error);

        if (mode === 1) {
          el('res-pct').textContent = Hasiba.formatNumber(res.value, 4);
          el('res-pct-tag').textContent = Hasiba.formatNumber(x, 2) + HasibaI18n.lbl('pctOfWord') + Hasiba.formatNumber(y, 2);
        } else if (mode === 2) {
          el('res-pct').textContent = Hasiba.formatPercent(res.value, 2);
          el('res-pct-tag').textContent = Hasiba.formatNumber(x, 2) + HasibaI18n.lbl('pctIsWord') + Hasiba.formatNumber(y, 2);
        } else {
          el('res-pct').textContent = (res.value > 0 ? '+' : '') + Hasiba.formatPercent(res.value, 2);
          el('res-pct-tag').textContent = res.direction === 'increase' ? HasibaI18n.lbl('pctInc') : res.direction === 'decrease' ? HasibaI18n.lbl('pctDec') : HasibaI18n.lbl('pctSame');
        }
        el('res-pct-steps').textContent = res.formula;
        Hasiba.setCopyText(el('res-pct').textContent + ' (' + res.formula + ')');

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawBarChart(el('chart-pct'), ['X', 'Y', HasibaI18n.lbl('pctResultLbl')], [Math.abs(x), Math.abs(y), Math.abs(res.value)], [tc.slate, tc.teal, tc.gold]);
      }
      document.querySelectorAll('[data-pct-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('[data-pct-mode]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          mode = parseInt(btn.dataset.pctMode, 10);
          updateLabels();
          run();
        });
      });
      ['pct-x', 'pct-y'].forEach(function (id) { el(id).addEventListener('input', run); });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('pct-x').value = 20; el('pct-y').value = 500;
        run();
      });
      Hasiba.onStateChange(function () { updateLabels(); run(); });
      updateLabels();
      run();
    },

    'compound-interest-calculator': function () {
      function run() {
        Hasiba.clearError();
        var init = el('ci-initial').value === '' ? 0 : numVal('ci-initial');
        var mo = el('ci-monthly').value === '' ? 0 : numVal('ci-monthly');
        var rate = numVal('ci-rate');
        var years = numVal('ci-years');
        var res = MathEngine.calcCompound(init, mo, rate, years);
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('res-final').textContent = Hasiba.formatMoney(res.finalAmount, c);
        el('res-contrib').textContent = Hasiba.formatMoney(res.totalContributions, c);
        el('res-interest').textContent = Hasiba.formatMoney(res.totalInterest, c);
        Hasiba.setCopyText(HasibaI18n.lbl('copyCiPrefix') + el('res-final').textContent);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawLineChart(
          el('chart-ci'),
          res.yearly.map(function (r) { return 'Y' + r.year; }),
          [
            { label: HasibaI18n.lbl('ciSeriesTotal'), values: res.yearly.map(function (r) { return r.balance; }), color: tc.teal },
            { label: HasibaI18n.lbl('ciSeriesContrib'), values: res.yearly.map(function (r) { return r.contributions; }), color: tc.gold }
          ]
        );

        el('ci-body').innerHTML = res.yearly.map(function (r) {
          return '<tr><td class="tabular">' + r.year + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(r.contributions, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(r.interest, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(r.balance, c) + '</td></tr>';
        }).join('');
      }
      ['ci-initial', 'ci-monthly', 'ci-rate', 'ci-years'].forEach(function (id) { el(id).addEventListener('input', run); });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('ci-initial').value = 100000; el('ci-monthly').value = 10000; el('ci-rate').value = 5; el('ci-years').value = 10;
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'salary-calculator': function () {
      var countryPresets = {
        custom: { tax: 10, ins: 9 },
        algeria: { tax: 15, ins: 9 },
        saudi: { tax: 0, ins: 9.75 },
        egypt: { tax: 10, ins: 11 },
        morocco: { tax: 15, ins: 6.74 },
        uae: { tax: 0, ins: 5 },
        global: { tax: 20, ins: 7.65 }
      };
      if (el('sal-country')) {
        el('sal-country').addEventListener('change', function () {
          var p = countryPresets[el('sal-country').value] || countryPresets.custom;
          el('sal-tax').value = p.tax;
          el('sal-ins').value = p.ins;
          run();
        });
      }
      function run() {
        Hasiba.clearError();
        var gross = numVal('sal-gross');
        var tax = el('sal-tax').value === '' ? 0 : numVal('sal-tax');
        var ins = el('sal-ins').value === '' ? 0 : numVal('sal-ins');
        var other = el('sal-other').value === '' ? 0 : numVal('sal-other');
        var bonus = el('sal-bonus').value === '' ? 0 : numVal('sal-bonus');
        var res = MathEngine.calcSalary(gross, tax, ins, other, bonus);
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('res-net-mo').textContent = Hasiba.formatMoney(res.netMonthly, c);
        el('res-net-yr').textContent = Hasiba.formatMoney(res.netYearly, c);
        el('res-tax-amt').textContent = Hasiba.formatMoney(res.taxAmount, c);
        el('res-ins-amt').textContent = Hasiba.formatMoney(res.insuranceAmount, c);
        Hasiba.setCopyText(HasibaI18n.lbl('copySalPrefix') + el('res-net-mo').textContent);

        el('sal-body').innerHTML = [
          [HasibaI18n.lbl('salRowGross'), res.gross],
          [HasibaI18n.lbl('salRowBonus'), res.bonus],
          [HasibaI18n.lbl('salRowTax'), -res.taxAmount],
          [HasibaI18n.lbl('salRowIns'), -res.insuranceAmount],
          [HasibaI18n.lbl('salRowOther'), -res.other],
          [HasibaI18n.lbl('salRowNet'), res.netMonthly]
        ].map(function (r) {
          return '<tr><td>' + r[0] + '</td><td class="tabular">' + Hasiba.formatMoney(r[1], c) + '</td></tr>';
        }).join('');

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawBarChart(el('chart-sal'), [
          HasibaI18n.lbl('salBarNet'),
          HasibaI18n.lbl('salBarTax'),
          HasibaI18n.lbl('salBarIns'),
          HasibaI18n.lbl('salBarOther'),
          HasibaI18n.lbl('salBarBonus')
        ], [res.netMonthly, res.taxAmount, res.insuranceAmount, res.other, res.bonus], [tc.teal, tc.rose, tc.gold, tc.slate, tc.emerald]);
      }
      ['sal-gross', 'sal-tax', 'sal-ins', 'sal-other', 'sal-bonus'].forEach(function (id) { el(id).addEventListener('input', run); });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        if (el('sal-country')) el('sal-country').value = 'custom';
        el('sal-gross').value = 12000; el('sal-tax').value = 10; el('sal-ins').value = 9; el('sal-other').value = 200; el('sal-bonus').value = 1000;
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'car-loan-calculator': function () {
      function run() {
        Hasiba.clearError();
        var price = numVal('car-price');
        var dp = el('car-down').value === '' ? 0 : numVal('car-down');
        var rate = numVal('car-rate');
        var months = numVal('car-months');
        var res = MathEngine.calcLoan(price, dp, rate, months, 'months');
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        var totalCost = dp + res.totalPayment;
        el('res-monthly').textContent = Hasiba.formatMoney(res.monthlyPayment, c);
        el('res-interest').textContent = Hasiba.formatMoney(res.totalInterest, c);
        el('res-total-cost').textContent = Hasiba.formatMoney(totalCost, c);
        el('res-loan-amt').textContent = Hasiba.formatMoney(res.principal, c);
        Hasiba.setCopyText(HasibaI18n.lbl('copyCarPrefix') + el('res-monthly').textContent);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawPieChart(el('chart-car'), [
          { label: HasibaI18n.lbl('carLoanAmt'), value: res.principal, color: tc.teal },
          { label: HasibaI18n.lbl('totalInterest'), value: res.totalInterest, color: tc.gold },
          { label: HasibaI18n.lbl('carDown'), value: dp, color: tc.slate }
        ]);

        el('car-body').innerHTML = res.schedule.map(function (r) {
          return '<tr><td class="tabular">' + r.month + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(r.payment, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(r.principal, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(r.interest, c) + '</td>' +
            '<td class="tabular">' + Hasiba.formatMoney(r.balance, c) + '</td></tr>';
        }).join('');
      }
      ['car-price', 'car-down', 'car-rate', 'car-months'].forEach(function (id) { el(id).addEventListener('input', run); });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('car-price').value = 120000; el('car-down').value = 24000; el('car-rate').value = 4.5; el('car-months').value = 60;
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'construction-calculator': function () {
      var defaults = { economic: 900, medium: 1400, luxury: 2200 };
      el('con-quality').addEventListener('change', function () {
        el('con-price').value = defaults[el('con-quality').value] || 1400;
        run();
      });
      function run() {
        Hasiba.clearError();
        var area = numVal('con-area');
        var price = numVal('con-price');
        var extra = el('con-extra').value === '' ? 0 : numVal('con-extra');
        var res = MathEngine.calcConstruction(area, price, extra);
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('res-total').textContent = Hasiba.formatMoney(res.total, c);
        el('res-structure').textContent = Hasiba.formatMoney(res.structure, c);
        el('res-finishing').textContent = Hasiba.formatMoney(res.finishing, c);
        el('res-extras').textContent = Hasiba.formatMoney(res.extras, c);
        el('res-m2').textContent = Hasiba.formatMoney(res.costPerM2, c);
        Hasiba.setCopyText(HasibaI18n.lbl('copyConPrefix') + el('res-total').textContent);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawPieChart(el('chart-con'), [
          { label: HasibaI18n.lbl('conBarStruct'), value: res.structure, color: tc.teal },
          { label: HasibaI18n.lbl('conBarFinish'), value: res.finishing, color: tc.gold },
          { label: HasibaI18n.lbl('conBarExtra'), value: res.extras, color: tc.blue }
        ]);
      }
      ['con-area', 'con-price', 'con-extra'].forEach(function (id) { el(id).addEventListener('input', run); });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('con-area').value = 150; el('con-quality').value = 'medium'; el('con-price').value = 1400; el('con-extra').value = 10;
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'bmi-calculator': function () {
      var catKeyMap = {
        underweight: 'bmiUnder',
        normal: 'bmiNormal',
        overweight: 'bmiOver',
        obese: 'bmiObese'
      };
      function run() {
        Hasiba.clearError();
        var w = numVal('bmi-weight');
        var h = numVal('bmi-height');
        var age = numVal('bmi-age');
        var res = MathEngine.calcBMI(w, h, age);
        if (res.error) return Hasiba.showError(res.error);

        var catTxt = HasibaI18n.lbl(catKeyMap[res.category]);
        el('res-bmi').textContent = Hasiba.formatNumber(res.bmi, 1);
        el('res-cat').textContent = catTxt;
        el('res-ideal').textContent = Hasiba.formatNumber(res.idealMin, 1) + ' – ' + Hasiba.formatNumber(res.idealMax, 1) + ' kg';
        Hasiba.setCopyText('BMI: ' + el('res-bmi').textContent + ' (' + catTxt + ')');

        HasibaCharts.drawGaugeChart(el('chart-bmi'), res.bmi, 12, 42, [
          { from: 12, to: 18.5, color: '#0284c7' },
          { from: 18.5, to: 25, color: '#16a34a' },
          { from: 25, to: 30, color: '#f59e0b' },
          { from: 30, to: 42, color: '#dc2626' }
        ], catTxt);
      }
      ['bmi-weight', 'bmi-height', 'bmi-age', 'bmi-gender'].forEach(function (id) { el(id).addEventListener('input', run); });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('bmi-weight').value = 72; el('bmi-height').value = 175; el('bmi-age').value = 28;
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'calorie-calculator': function () {
      function run() {
        Hasiba.clearError();
        var age = numVal('cal-age');
        var gender = el('cal-gender').value;
        var w = numVal('cal-weight');
        var h = numVal('cal-height');
        var act = parseFloat(el('cal-activity').value);
        var goal = el('cal-goal').value;
        var res = MathEngine.calcCalories(age, gender, w, h, act, goal);
        if (res.error) return Hasiba.showError(res.error);

        el('res-target').textContent = Hasiba.formatNumber(res.target, 0) + ' kcal';
        el('res-bmr').textContent = Hasiba.formatNumber(res.bmr, 0) + ' kcal';
        el('res-tdee').textContent = Hasiba.formatNumber(res.tdee, 0) + ' kcal';
        el('res-protein').textContent = Hasiba.formatNumber(res.proteinG, 0) + ' g';
        el('res-carbs').textContent = Hasiba.formatNumber(res.carbsG, 0) + ' g';
        el('res-fat').textContent = Hasiba.formatNumber(res.fatG, 0) + ' g';
        Hasiba.setCopyText(HasibaI18n.lbl('copyCalPrefix') + el('res-target').textContent);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawPieChart(el('chart-cal'), [
          { label: HasibaI18n.lbl('calProtein'), value: res.proteinG * 4, color: tc.teal },
          { label: HasibaI18n.lbl('calCarbs'), value: res.carbsG * 4, color: tc.gold },
          { label: HasibaI18n.lbl('calFat'), value: res.fatG * 9, color: tc.blue }
        ]);
      }
      ['cal-age', 'cal-gender', 'cal-weight', 'cal-height', 'cal-activity', 'cal-goal'].forEach(function (id) {
        el(id).addEventListener('input', run);
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('cal-age').value = 30; el('cal-gender').value = 'male'; el('cal-weight').value = 75;
        el('cal-height').value = 175; el('cal-activity').value = '1.55'; el('cal-goal').value = 'maintain';
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'age-calculator': function () {
      var daysAr = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      var daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      var hijriMonthsAr = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
      var hijriMonthsEn = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah'];
      function run() {
        Hasiba.clearError();
        var res = MathEngine.calcAge(el('age-dob').value);
        if (res.error) return Hasiba.showError(res.error);

        var isAr = Hasiba.getLang() === 'ar';
        el('res-age').textContent =
          res.years + ' ' + HasibaI18n.lbl('ageYearsWord') + ', ' +
          res.months + ' ' + HasibaI18n.lbl('ageMonthsWord') + ', ' +
          res.days + ' ' + HasibaI18n.lbl('ageDaysWord');
        el('res-days').textContent = Hasiba.formatNumber(res.totalDays, 0);
        el('res-hours').textContent = Hasiba.formatNumber(res.totalHours, 0);
        el('res-minutes').textContent = Hasiba.formatNumber(res.totalMinutes, 0);
        el('res-next-bday').textContent = res.nextBirthdayDays === 0
          ? HasibaI18n.lbl('ageTodayBang')
          : Hasiba.formatNumber(res.nextBirthdayDays, 0) + ' ' + HasibaI18n.lbl('ageDayWord');
        el('res-dow').textContent = isAr ? daysAr[res.dayOfWeek] : daysEn[res.dayOfWeek];
        var hMonths = isAr ? hijriMonthsAr : hijriMonthsEn;
        el('res-hijri').textContent = res.birthHijri.day + ' ' + (hMonths[res.birthHijri.month - 1] || res.birthHijri.month) + ' ' + res.birthHijri.year + HasibaI18n.lbl('ageHijriSuffix');
        Hasiba.setCopyText(HasibaI18n.lbl('copyAgePrefix') + el('res-age').textContent);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawBarChart(el('chart-age'), [
          HasibaI18n.lbl('years'),
          HasibaI18n.lbl('ageTotalMonthsLbl'),
          HasibaI18n.lbl('ageWeeksLbl')
        ], [res.years, res.years * 12 + res.months, Math.floor(res.totalDays / 7)], [tc.teal, tc.gold, tc.blue]);
      }
      el('age-dob').addEventListener('input', run);
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('age-dob').value = '1995-05-15';
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'pregnancy-calculator': function () {
      function getBabySize(wk) {
        if (wk < 5) return HasibaI18n.lbl('baby1');
        if (wk < 8) return HasibaI18n.lbl('baby2');
        if (wk < 12) return HasibaI18n.lbl('baby3');
        if (wk < 16) return HasibaI18n.lbl('baby4');
        if (wk < 20) return HasibaI18n.lbl('baby5');
        if (wk < 25) return HasibaI18n.lbl('baby6');
        if (wk < 32) return HasibaI18n.lbl('baby7');
        return HasibaI18n.lbl('baby8');
      }
      function defaultLmp() {
        var d = new Date(Date.now() - 84 * 86400000);
        return d.toISOString().slice(0, 10);
      }
      if (!el('preg-lmp').value) el('preg-lmp').value = defaultLmp();
      function run() {
        Hasiba.clearError();
        var res = MathEngine.calcPregnancy(el('preg-lmp').value);
        if (res.error) return Hasiba.showError(res.error);

        el('res-due').textContent = res.dueDate.toLocaleDateString(Hasiba.getLocale(), { year: 'numeric', month: 'long', day: 'numeric' });
        el('res-week').textContent = HasibaI18n.lbl('pregWeekWord') + ' ' + res.currentWeek + ' (+ ' + res.extraDays + ' ' + HasibaI18n.lbl('pregDaysPlus') + ')';
        el('res-trimester').textContent = res.trimester === 1 ? HasibaI18n.lbl('pregTri1') : res.trimester === 2 ? HasibaI18n.lbl('pregTri2') : HasibaI18n.lbl('pregTri3');
        el('res-rem').textContent = res.weeksRemaining + ' ' + HasibaI18n.lbl('pregWeeksWord');
        el('res-size').textContent = getBabySize(res.currentWeek);
        Hasiba.setCopyText(HasibaI18n.lbl('copyPregPrefix') + el('res-due').textContent + ' | ' + el('res-week').textContent);

        HasibaCharts.drawGaugeChart(el('chart-preg'), Math.min(40, res.currentWeek), 0, 40, [
          { from: 0, to: 13, color: '#0284c7' },
          { from: 13, to: 27, color: '#0f766e' },
          { from: 27, to: 40, color: '#f59e0b' }
        ], HasibaI18n.lbl('pregWeekWord') + ' ' + res.currentWeek + ' / 40');
      }
      el('preg-lmp').addEventListener('input', run);
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('preg-lmp').value = defaultLmp();
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'water-calculator': function () {
      function run() {
        Hasiba.clearError();
        var w = numVal('water-weight');
        var act = el('water-activity').value;
        var cli = el('water-climate').value;
        var res = MathEngine.calcWater(w, act, cli);
        if (res.error) return Hasiba.showError(res.error);

        el('res-liters').textContent = Hasiba.formatNumber(res.liters, 2) + ' ' + HasibaI18n.lbl('literUnit');
        el('res-glasses').textContent = Hasiba.formatNumber(Math.ceil(res.glasses), 0) + ' ' + HasibaI18n.lbl('glassesUnit');
        Hasiba.setCopyText(HasibaI18n.lbl('copyWaterPrefix') + el('res-liters').textContent);

        var totalG = Math.ceil(res.glasses);
        var slotKeys = ['wSlot1', 'wSlot2', 'wSlot3', 'wSlot4', 'wSlot5', 'wSlot6'];
        var perSlot = Math.max(1, Math.round(totalG / slotKeys.length));
        el('water-schedule').innerHTML = slotKeys.map(function (sk, i) {
          var gCount = i === slotKeys.length - 1 ? Math.max(1, totalG - perSlot * (slotKeys.length - 1)) : perSlot;
          return '<tr><td>' + HasibaI18n.lbl(sk) + '</td><td class="tabular">' + gCount + ' ' + HasibaI18n.lbl('glassUnitShort') + ' (' + Hasiba.formatNumber(gCount * 0.25, 2) + ' ' + HasibaI18n.lbl('literUnit') + ')</td></tr>';
        }).join('');

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawBarChart(el('chart-water'), [
          HasibaI18n.lbl('wBarBase'),
          HasibaI18n.lbl('wBarAct'),
          HasibaI18n.lbl('wBarCli'),
          HasibaI18n.lbl('wBarTotal')
        ], [res.base, res.actAdd, Math.max(0, res.cliAdd), res.liters], [tc.blue, tc.teal, tc.gold, tc.emerald]);
      }
      ['water-weight', 'water-activity', 'water-climate'].forEach(function (id) { el(id).addEventListener('input', run); });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('water-weight').value = 70; el('water-activity').value = 'medium'; el('water-climate').value = 'normal';
        run();
      });
      Hasiba.onStateChange(run);
      run();
    },

    'bac-calculator': function () {
      var KEY = 'hasiba_bac_subjects_v2';
      function getDefaultRows() {
        var isAr = Hasiba.getLang() === 'ar';
        return [
          { name: isAr ? 'الرياضيات' : 'Mathematics', grade: 15.5, coeff: 5 },
          { name: isAr ? 'العلوم الفيزيائية' : 'Physics', grade: 14.0, coeff: 5 },
          { name: isAr ? 'اللغة العربية' : 'Literature', grade: 13.5, coeff: 3 },
          { name: isAr ? 'اللغة الإنجليزية' : 'English', grade: 16.0, coeff: 2 }
        ];
      }
      var rows = getDefaultRows();
      try {
        var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (Array.isArray(saved) && saved.length) rows = saved;
      } catch (e) {}

      var mentionKeyMap = {
        fail: 'mentionFail',
        passable: 'mentionPass',
        assez_bien: 'mentionAssez',
        bien: 'mentionBien',
        tres_bien: 'mentionTres'
      };

      function save() {
        try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) {}
      }

      function renderRows() {
        el('bac-rows').innerHTML = rows.map(function (r, idx) {
          return '<tr>' +
            '<td><input type="text" class="form-input bac-name" data-idx="' + idx + '" value="' + String(r.name).replace(/"/g, '&quot;') + '"></td>' +
            '<td><input type="number" step="0.25" min="0" max="20" class="form-input bac-grade" data-idx="' + idx + '" value="' + r.grade + '"></td>' +
            '<td><input type="number" step="1" min="1" max="20" class="form-input bac-coeff" data-idx="' + idx + '" value="' + r.coeff + '"></td>' +
            '<td><button type="button" class="btn-danger-sm bac-del" data-idx="' + idx + '">' + HasibaI18n.lbl('deleteRow') + '</button></td>' +
          '</tr>';
        }).join('');

        document.querySelectorAll('.bac-name').forEach(function (inp) {
          inp.addEventListener('input', function () { rows[inp.dataset.idx].name = inp.value; save(); run(); });
        });
        document.querySelectorAll('.bac-grade').forEach(function (inp) {
          inp.addEventListener('input', function () { rows[inp.dataset.idx].grade = parseFloat(inp.value); save(); run(); });
        });
        document.querySelectorAll('.bac-coeff').forEach(function (inp) {
          inp.addEventListener('input', function () { rows[inp.dataset.idx].coeff = parseFloat(inp.value); save(); run(); });
        });
        document.querySelectorAll('.bac-del').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (rows.length > 1) {
              rows.splice(parseInt(btn.dataset.idx, 10), 1);
              save(); renderRows(); run();
            }
          });
        });
      }

      function run() {
        Hasiba.clearError();
        var res = MathEngine.calcBac(rows);
        if (res.error) return Hasiba.showError(res.error);

        var mentionTxt = HasibaI18n.lbl(mentionKeyMap[res.mention]);
        el('res-avg').textContent = Hasiba.formatNumber(res.average, 2) + ' / 20';
        el('res-mention').textContent = mentionTxt;
        el('res-coeff').textContent = Hasiba.formatNumber(res.totalCoeff, 0);
        Hasiba.setCopyText(HasibaI18n.lbl('copyBacPrefix') + el('res-avg').textContent + ' — ' + mentionTxt);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawBarChart(
          el('chart-bac'),
          rows.map(function (r) { return r.name || HasibaI18n.lbl('colSubject'); }),
          rows.map(function (r) { return Number(r.grade) || 0; }),
          tc.teal
        );
      }

      el('bac-add').addEventListener('click', function () {
        rows.push({ name: HasibaI18n.lbl('newSubjectName'), grade: 12, coeff: 2 });
        save(); renderRows(); run();
      });
      el('reset-btn').addEventListener('click', function () {
        localStorage.removeItem(KEY);
        rows = getDefaultRows();
        save(); renderRows(); run();
      });
      el('calc-btn').addEventListener('click', run);
      renderRows();
      Hasiba.onStateChange(function () {
        try {
          if (!localStorage.getItem(KEY)) rows = getDefaultRows();
        } catch (e) {}
        renderRows();
        run();
      });
      run();
    },

    'gpa-calculator': function () {
      var KEY = 'hasiba_gpa_courses_v2';
      function getDefaultCourses() {
        var isAr = Hasiba.getLang() === 'ar';
        return [
          { name: isAr ? 'الرياضيات المتقدمة' : 'Calculus & Math', system: 'af', grade: 'A', credits: 3 },
          { name: isAr ? 'البرمجة وهياكل البيانات' : 'Data Structures', system: 'af', grade: 'B+', credits: 4 },
          { name: isAr ? 'الفيزياء العامة' : 'General Physics', system: '20', grade: 16, credits: 3 },
          { name: isAr ? 'مهارات الاتصال' : 'Communication Skills', system: '100', grade: 88, credits: 2 }
        ];
      }
      var courses = getDefaultCourses();
      try {
        var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (Array.isArray(saved) && saved.length) courses = saved;
      } catch (e) {}

      function save() { try { localStorage.setItem(KEY, JSON.stringify(courses)); } catch (e) {} }

      function renderRows() {
        el('gpa-rows').innerHTML = courses.map(function (c, idx) {
          return '<tr>' +
            '<td><input type="text" class="form-input gpa-name" data-idx="' + idx + '" value="' + String(c.name).replace(/"/g, '&quot;') + '"></td>' +
            '<td><select class="form-select gpa-sys" data-idx="' + idx + '">' +
              '<option value="af"' + (c.system === 'af' ? ' selected' : '') + '>A - F</option>' +
              '<option value="20"' + (c.system === '20' ? ' selected' : '') + '>/ 20</option>' +
              '<option value="100"' + (c.system === '100' ? ' selected' : '') + '>/ 100</option>' +
            '</select></td>' +
            '<td><input type="text" class="form-input gpa-grade" data-idx="' + idx + '" value="' + c.grade + '"></td>' +
            '<td><input type="number" min="1" max="12" step="0.5" class="form-input gpa-cr" data-idx="' + idx + '" value="' + c.credits + '"></td>' +
            '<td><button type="button" class="btn-danger-sm gpa-del" data-idx="' + idx + '">' + HasibaI18n.lbl('deleteRow') + '</button></td>' +
          '</tr>';
        }).join('');

        document.querySelectorAll('.gpa-name').forEach(function (inp) {
          inp.addEventListener('input', function () { courses[inp.dataset.idx].name = inp.value; save(); run(); });
        });
        document.querySelectorAll('.gpa-sys').forEach(function (sel) {
          sel.addEventListener('change', function () {
            var idx = sel.dataset.idx;
            courses[idx].system = sel.value;
            courses[idx].grade = sel.value === 'af' ? 'A' : sel.value === '20' ? 15 : 85;
            save(); renderRows(); run();
          });
        });
        document.querySelectorAll('.gpa-grade').forEach(function (inp) {
          inp.addEventListener('input', function () { courses[inp.dataset.idx].grade = inp.value; save(); run(); });
        });
        document.querySelectorAll('.gpa-cr').forEach(function (inp) {
          inp.addEventListener('input', function () { courses[inp.dataset.idx].credits = parseFloat(inp.value); save(); run(); });
        });
        document.querySelectorAll('.gpa-del').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (courses.length > 1) { courses.splice(parseInt(btn.dataset.idx, 10), 1); save(); renderRows(); run(); }
          });
        });
      }

      function run() {
        Hasiba.clearError();
        var res = MathEngine.calcGPA(courses);
        if (res.error) return Hasiba.showError(res.error);

        el('res-gpa').textContent = Hasiba.formatNumber(res.gpa, 2) + ' / 4.00';
        el('res-credits').textContent = Hasiba.formatNumber(res.totalCredits, 1);
        Hasiba.setCopyText(HasibaI18n.lbl('copyGpaPrefix') + el('res-gpa').textContent);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawBarChart(
          el('chart-gpa'),
          res.rows.map(function (r) { return r.name || HasibaI18n.lbl('colCourse'); }),
          res.rows.map(function (r) { return r.gp; }),
          tc.teal
        );
      }

      el('gpa-add').addEventListener('click', function () {
        courses.push({ name: HasibaI18n.lbl('newCourseName'), system: 'af', grade: 'B', credits: 3 });
        save(); renderRows(); run();
      });
      el('reset-btn').addEventListener('click', function () {
        localStorage.removeItem(KEY);
        courses = getDefaultCourses();
        save(); renderRows(); run();
      });
      el('calc-btn').addEventListener('click', run);
      renderRows();
      Hasiba.onStateChange(function () {
        try {
          if (!localStorage.getItem(KEY)) courses = getDefaultCourses();
        } catch (e) {}
        renderRows();
        run();
      });
      run();
    },

    'unit-converter': function () {
      var unitKeysMap = {
        length: [['m', 'unit_m'], ['km', 'unit_km'], ['cm', 'unit_cm'], ['mile', 'unit_mile'], ['foot', 'unit_foot'], ['inch', 'unit_inch']],
        weight: [['kg', 'unit_kg'], ['g', 'unit_g'], ['lb', 'unit_lb'], ['oz', 'unit_oz']],
        area: [['m2', 'unit_m2'], ['km2', 'unit_km2'], ['hectare', 'unit_hectare'], ['acre', 'unit_acre']],
        temperature: [['C', 'unit_C'], ['F', 'unit_F'], ['K', 'unit_K']],
        speed: [['km/h', 'unit_kmh'], ['m/s', 'unit_ms'], ['mph', 'unit_mph']]
      };
      var category = 'length';

      function fillUnits(preserveSelection) {
        var prevFrom = el('unit-from').value;
        var prevTo = el('unit-to').value;
        var list = unitKeysMap[category];
        var opts = list.map(function (u) {
          return '<option value="' + u[0] + '">' + HasibaI18n.lbl(u[1]) + '</option>';
        }).join('');
        el('unit-from').innerHTML = opts;
        el('unit-to').innerHTML = opts;
        if (preserveSelection && list.some(function (u) { return u[0] === prevFrom; })) {
          el('unit-from').value = prevFrom;
          el('unit-to').value = list.some(function (u) { return u[0] === prevTo; }) ? prevTo : list[1][0];
        } else {
          el('unit-from').value = list[0][0];
          el('unit-to').value = list[1][0];
        }
      }

      function run() {
        Hasiba.clearError();
        var val = numVal('unit-val');
        var from = el('unit-from').value;
        var to = el('unit-to').value;
        var res = MathEngine.calcUnit(category, val, from, to);
        if (res.error) return Hasiba.showError(res.error);

        el('res-unit').textContent = Hasiba.formatNumber(res.result, 6) + ' ' + to;
        el('res-formula').textContent = res.formula;
        Hasiba.setCopyText(val + ' ' + from + ' = ' + el('res-unit').textContent);

        var allRows = unitKeysMap[category].map(function (u) {
          var r = MathEngine.calcUnit(category, val, from, u[0]);
          return { label: HasibaI18n.lbl(u[1]), val: r.result };
        });
        el('unit-table-body').innerHTML = allRows.map(function (r) {
          return '<tr><td>' + r.label + '</td><td class="tabular">' + Hasiba.formatNumber(r.val, 6) + '</td></tr>';
        }).join('');

        HasibaCharts.drawBarChart(
          el('chart-unit'),
          allRows.map(function (r) { return r.label.split(' ')[0]; }),
          allRows.map(function (r) { return Math.abs(r.val); }),
          HasibaCharts.getThemeColors().teal
        );
      }

      document.querySelectorAll('[data-unit-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('[data-unit-cat]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          category = btn.dataset.unitCat;
          fillUnits(false);
          run();
        });
      });
      ['unit-val', 'unit-from', 'unit-to'].forEach(function (id) { el(id).addEventListener('input', run); });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () { el('unit-val').value = 100; fillUnits(false); run(); });
      fillUnits(false);
      Hasiba.onStateChange(function () { fillUnits(true); run(); });
      run();
    },

    'energy-calculator': function () {
      var mode = 'electricity';
      function togglePanels() {
        el('elec-fields').style.display = mode === 'electricity' ? 'grid' : 'none';
        el('fuel-fields').style.display = mode === 'fuel' ? 'grid' : 'none';
      }
      function run() {
        Hasiba.clearError();
        var c = Hasiba.getCurrency();
        var tc = HasibaCharts.getThemeColors();
        var pLabels = [HasibaI18n.lbl('periodMo'), HasibaI18n.lbl('periodQtr'), HasibaI18n.lbl('periodHalf'), HasibaI18n.lbl('periodYr')];
        if (mode === 'electricity') {
          var res = MathEngine.calcElectricity(numVal('en-watt'), numVal('en-hours'), numVal('en-days'), numVal('en-kwh-price'));
          if (res.error) return Hasiba.showError(res.error);
          el('res-usage-lbl').textContent = HasibaI18n.lbl('enUsageKwh');
          el('res-usage').textContent = Hasiba.formatNumber(res.kwh, 2) + ' kWh';
          el('res-monthly').textContent = Hasiba.formatMoney(res.monthlyCost, c);
          el('res-yearly').textContent = Hasiba.formatMoney(res.yearlyCost, c);
          HasibaCharts.drawBarChart(el('chart-energy'), pLabels, [res.monthlyCost, res.monthlyCost * 3, res.monthlyCost * 6, res.yearlyCost], tc.teal);
        } else {
          var resF = MathEngine.calcFuel(numVal('fl-dist'), numVal('fl-cons'), numVal('fl-price'));
          if (resF.error) return Hasiba.showError(resF.error);
          el('res-usage-lbl').textContent = HasibaI18n.lbl('enUsageFuel');
          el('res-usage').textContent = Hasiba.formatNumber(resF.liters, 2) + ' L';
          el('res-monthly').textContent = Hasiba.formatMoney(resF.monthlyCost, c);
          el('res-yearly').textContent = Hasiba.formatMoney(resF.yearlyCost, c);
          HasibaCharts.drawBarChart(el('chart-energy'), pLabels, [resF.monthlyCost, resF.monthlyCost * 3, resF.monthlyCost * 6, resF.yearlyCost], tc.gold);
        }
        Hasiba.setCopyText(el('res-usage').textContent + ' | ' + el('res-monthly').textContent);
      }
      document.querySelectorAll('[data-energy-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('[data-energy-mode]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          mode = btn.dataset.energyMode;
          togglePanels();
          run();
        });
      });
      ['en-watt', 'en-hours', 'en-days', 'en-kwh-price', 'fl-dist', 'fl-cons', 'fl-price'].forEach(function (id) {
        el(id).addEventListener('input', run);
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('en-watt').value = 1500; el('en-hours').value = 6; el('en-days').value = 30; el('en-kwh-price').value = 0.18;
        el('fl-dist').value = 1200; el('fl-cons').value = 8; el('fl-price').value = 1.0;
        run();
      });
      togglePanels();
      Hasiba.onStateChange(run);
      run();
    },

    'retirement-calculator': function () {
      var presets = {
        // --- AFRICA ---
        algeria: {
          region: 'africa',
          ar: 'الجزائر — الصندوق الوطني للتقاعد CNR (2.5% × السنوات، سقف 80%)',
          en: 'Algeria — CNR (2.5% × years, max 80%)',
          baseKey: 'retAvgSalary',
          rate: 2.5,
          max: 80,
          end: 0.5,
          formulaEn: 'min(Avg Salary × 80%, Avg Salary (Best 5 Yrs) × Years × 2.5%)',
          formulaAr: 'min(متوسط الراتب × 80%, متوسط أفضل 5 سنوات × السنوات × 2.5%)'
        },
        morocco_cmr: {
          region: 'africa',
          ar: 'المغرب — الوظيفة العمومية CMR (2.0% بعد 2017 / 2.5% قبلها، سقف 100%)',
          en: 'Morocco — Public Sector CMR (2.0%/yr post-2017, max 100%)',
          baseKey: 'retAvgSalary',
          rate: 2.0,
          max: 100,
          end: 0.5,
          formulaEn: 'min(Ref Salary × 100%, Ref Salary × Years × 2.0%) [2.5%/yr for pre-2017 service]',
          formulaAr: 'min(الأجر المرجعي × 100%, الأجر المرجعي × السنوات × 2.0%) [2.5% قبل 2017]'
        },
        morocco_cnss: {
          region: 'africa',
          ar: 'المغرب — القطاع الخاص CNSS (50% عند 9 سنوات + زيادة تدريجية، سقف 70%)',
          en: 'Morocco — Private CNSS (50% at 9y + 1%/216 days, max 70%)',
          baseKey: 'retAvgSalary',
          tiered: true,
          rate: 2.33,
          max: 70,
          end: 0.5,
          formulaEn: '50% at 9 yrs (3,240 days) + 1% per 216 days, capped at 70% (Avg last 96 mos)',
          formulaAr: '50% عند 3,240 يوماً (9 سنوات) + 1% لكل 216 يوماً، بسقف 70% (متوسط آخر 96 شهراً)'
        },
        egypt: {
          region: 'africa',
          ar: 'مصر — قانون التأمينات 148 لسنة 2019 (1/45 ≈ 2.22% × السنوات، سقف 80%)',
          en: 'Egypt — Social Insurance Law 148 (1/45 ≈ 2.22%/yr, max 80%)',
          baseKey: 'retAvgSalary',
          rate: 2.22,
          max: 80,
          end: 0.5,
          formulaEn: 'min(Settlement Wage × 80%, Settlement Wage × Years × (1/45 ≈ 2.22%))',
          formulaAr: 'min(أجر التسوية × 80%, أجر التسوية × السنوات × (1/45 ≈ 2.22%))'
        },
        tunisia_cnss: {
          region: 'africa',
          ar: 'تونس — القطاع الخاص CNSS (40% لأول 10 سنوات + 2%/سنة، سقف 80%)',
          en: 'Tunisia — Private CNSS (40% first 10y + 2%/yr, max 80%)',
          baseKey: 'retAvgSalary',
          tiered: true,
          rate: 2.67,
          max: 80,
          end: 0.5,
          formulaEn: '40% for first 10 yrs + 0.5%/quarter (2%/yr) thereafter, capped at 80%',
          formulaAr: '40% لأول 10 سنوات + 0.5% لكل ثلاثي (2%/سنة) بعد ذلك، بسقف 80%'
        },
        tunisia_cnrps: {
          region: 'africa',
          ar: 'تونس — الوظيفة العمومية CNRPS (2%/3%/2%، سقف 90%)',
          en: 'Tunisia — Public CNRPS (2%/3%/2% tiered, max 90%)',
          baseKey: 'retLastSalary',
          tiered: true,
          rate: 2.4,
          max: 90,
          end: 0.5,
          formulaEn: '2%/yr (yrs 1–10) + 3%/yr (yrs 11–20) + 2%/yr (>20), capped at 90%',
          formulaAr: '2%/سنة (1–10) + 3%/سنة (11–20) + 2%/سنة (أكثر من 20)، بسقف 90%'
        },
        south_africa: {
          region: 'africa',
          ar: 'جنوب أفريقيا (تقدير 1/55 ≈ 1.82% × السنوات × آخر راتب)',
          en: 'South Africa — GEPF / DB Est. (1.82% × years, max 100%)',
          baseKey: 'retLastSalary',
          rate: 1.82,
          max: 100,
          end: 0.5,
          formulaEn: 'min(Final Salary × 100%, Final Salary × Years × (1/55 ≈ 1.82%))',
          formulaAr: 'min(آخر راتب × 100%, آخر راتب × السنوات × (1/55 ≈ 1.82%))'
        },
        nigeria: {
          region: 'africa',
          ar: 'نيجيريا / غانا / كينيا (تقدير مساهمي ~1.8% × السنوات، سقف 80%)',
          en: 'Nigeria / Ghana / Kenya (Est. ~1.8% × years, max 80%)',
          baseKey: 'retAvgSalary',
          rate: 1.8,
          max: 80,
          end: 0.5,
          formulaEn: 'min(Avg Salary × 80%, Avg Salary × Years × 1.80%) [Contributory Est.]',
          formulaAr: 'min(متوسط الراتب × 80%, متوسط الراتب × السنوات × 1.80%) [تقدير استرشادي]'
        },
        africa_other: {
          region: 'africa',
          ar: 'باقي دول أفريقيا (نسبة سنوية قابلة للتعديل)',
          en: 'Other African Countries (editable rate %)',
          baseKey: 'retRefSalary',
          rate: 2.0,
          max: 80,
          end: 0.5
        },

        // --- ASIA & MIDDLE EAST ---
        saudi: {
          region: 'asia',
          ar: 'السعودية — التأمينات الاجتماعية GOSI (2.5% × السنوات، سقف 100%)',
          en: 'Saudi Arabia — GOSI (2.5% × years × last 2y avg, max 100%)',
          baseKey: 'retAvgSalary2y',
          rate: 2.5,
          max: 100,
          end: 0.65,
          formulaEn: 'min(Last 2-Yr Avg × 100%, Last 2-Yr Avg × Months / 480 [2.5%/yr])',
          formulaAr: 'min(متوسط آخر سنتين × 100%, متوسط آخر سنتين × الأشهر / 480 [2.5%/سنة])'
        },
        uae: {
          region: 'asia',
          ar: 'الإمارات — هيئة المعاشات GPSSA (2.67% × السنوات، سقف 100%)',
          en: 'UAE — GPSSA Law 57/2023 (2.67% × years, max 100%)',
          baseKey: 'retAvgSalary',
          rate: 2.67,
          max: 100,
          end: 0.7,
          formulaEn: 'min(Avg Calc Salary × 100%, Avg Calc Salary × Years × 2.67%) [80% at 30y]',
          formulaAr: 'min(متوسط الراتب × 100%, متوسط الراتب × السنوات × 2.67%) [80% عند 30 سنة]'
        },
        jordan: {
          region: 'asia',
          ar: 'الأردن — الضمان الاجتماعي SSC (2.5% × السنوات، سقف 75%)',
          en: 'Jordan — SSC (2.5% × years × last 60m avg, max 75%)',
          baseKey: 'retAvgSalary',
          rate: 2.5,
          max: 75,
          end: 0.5,
          formulaEn: 'min(Avg 60m Salary × 75%, Avg 60m Salary × Years × 2.5%)',
          formulaAr: 'min(متوسط آخر 60 شهراً × 75%, متوسط آخر 60 شهراً × السنوات × 2.5%)'
        },
        qatar_kuwait: {
          region: 'asia',
          ar: 'الكويت / قطر / البحرين (تقدير 2.5% × السنوات، سقف 95%)',
          en: 'Kuwait / Qatar / Bahrain (Est. 2.5% × years, max 95%)',
          baseKey: 'retLastSalary',
          rate: 2.5,
          max: 95,
          end: 0.75,
          formulaEn: 'min(Ref Salary × 95%, Ref Salary × Years × 2.5%)',
          formulaAr: 'min(الراتب المرجعي × 95%, الراتب المرجعي × السنوات × 2.5%)'
        },
        turkey: {
          region: 'asia',
          ar: 'تركيا — الضمان الاجتماعي SGK (~2.0% × السنوات، سقف 90%)',
          en: 'Turkey — SGK (est. 2.0% × years × indexed avg, max 90%)',
          baseKey: 'retAvgSalary',
          rate: 2.0,
          max: 90,
          end: 0.83,
          formulaEn: 'min(Indexed Avg Earnings × 90%, Indexed Avg Earnings × Years × 2.0%)',
          formulaAr: 'min(متوسط الأجر المحدث × 90%, متوسط الأجر المحدث × السنوات × 2.0%)'
        },
        india: {
          region: 'asia',
          ar: 'الهند — معادلة EPS-95 (الراتب × السنوات ÷ 70 ≈ 1.43%/سنة)',
          en: 'India — EPS-95 Formula (Salary × Years / 70 ≈ 1.43%/yr)',
          baseKey: 'retAvgSalary',
          rate: 1.43,
          max: 75,
          end: 0.5,
          formulaEn: 'Monthly Pension = (Avg 60m Pensionable Salary × Service Years) / 70 [~1.43%/yr]',
          formulaAr: 'المعاش الشهري = (متوسط راتب آخر 60 شهراً × سنوات الخدمة) ÷ 70 [≈ 1.43%/سنة]'
        },
        indonesia_malaysia: {
          region: 'asia',
          ar: 'اليابان / ماليزيا / إندونيسيا (تقدير ~1.8% × السنوات، سقف 80%)',
          en: 'Japan / Malaysia / Indonesia (Est. ~1.8%/yr, max 80%)',
          baseKey: 'retAvgSalary',
          rate: 1.8,
          max: 80,
          end: 0.5
        },
        asia_other: {
          region: 'asia',
          ar: 'باقي دول آسيا والشرق الأوسط (نسبة سنوية قابلة للتعديل)',
          en: 'Other Asian Countries (editable rate %)',
          baseKey: 'retRefSalary',
          rate: 2.0,
          max: 80,
          end: 0.5
        },

        // --- EUROPE ---
        france: {
          region: 'europe',
          ar: 'فرنسا — التقاعد الأساسي Régime Général (50% معدل كامل عند 43 سنة، ~1.16%/سنة)',
          en: 'France — Régime Général (50% full rate × yrs/43 ≈ 1.16%/yr)',
          baseKey: 'retAvgSalary',
          rate: 1.16,
          max: 50,
          end: 0.25,
          formulaEn: 'Basic State = SAM (Best 25 Yrs) × 50% × (Years / 43) [Excl. Agirc-Arrco]',
          formulaAr: 'التقاعد الأساسي = متوسط أفضل 25 سنة × 50% × (السنوات ÷ 43) [دون التكميلي]'
        },
        germany: {
          region: 'europe',
          ar: 'ألمانيا — معادلة النقاط Rentenformel (تقدير ~1.15%/سنة، سقف 70%)',
          en: 'Germany — Rentenformel Est. (~1.15%/yr Earnings Points, max 70%)',
          baseKey: 'retAvgSalary',
          rate: 1.15,
          max: 70,
          end: 0.25,
          formulaEn: 'Rentenformel Est. = Earnings Points × Access Factor (1.0) × Rentenwert [~1.15%/yr]',
          formulaAr: 'معادلة ألمانيا التقديرية = نقاط الدخل × معامل العمر × قيمة النقطة [≈ 1.15%/سنة]'
        },
        uk: {
          region: 'europe',
          ar: 'بريطانيا — معاش التقاعد المهني والحكومي (~1.67% × السنوات، سقف 67%)',
          en: 'United Kingdom — Workplace DB / State Est. (~1.67%/yr, max 67%)',
          baseKey: 'retAvgSalary',
          rate: 1.67,
          max: 67,
          end: 0.25,
          formulaEn: 'DB Est. = Years × (1/60 ≈ 1.67%) × Avg Salary [State Pension: Years/35 × Full Rate]',
          formulaAr: 'التقدير = السنوات × (1/60 ≈ 1.67%) × متوسط الراتب [الحكومي: السنوات÷35 من الكامل]'
        },
        spain: {
          region: 'europe',
          ar: 'إسبانيا — Seguridad Social (50% عند 15 سنة + ~2.27%/سنة حتى 100%)',
          en: 'Spain — Seguridad Social (50% at 15y + ~2.27%/yr, max 100%)',
          baseKey: 'retAvgSalary',
          tiered: true,
          rate: 2.7,
          max: 100,
          end: 0.25,
          formulaEn: '50% at 15 yrs + ~2.27%/yr up to 100% at 37 yrs × Regulatory Base (Last 25 yrs)',
          formulaAr: '50% عند 15 سنة + ≈2.27%/سنة حتى 100% عند 37 سنة × القاعدة التنظيمية'
        },
        italy_netherlands: {
          region: 'europe',
          ar: 'إيطاليا / هولندا / بلجيكا (تقدير ~1.85% × السنوات، سقف 80%)',
          en: 'Italy / Netherlands / Belgium (Est. ~1.85%/yr, max 80%)',
          baseKey: 'retAvgSalary',
          rate: 1.85,
          max: 80,
          end: 0.25
        },
        europe_other: {
          region: 'europe',
          ar: 'باقي دول أوروبا (نسبة سنوية قابلة للتعديل)',
          en: 'Other European Countries (editable rate %)',
          baseKey: 'retRefSalary',
          rate: 1.75,
          max: 80,
          end: 0.25
        },

        // --- AMERICAS ---
        usa: {
          region: 'americas',
          ar: 'الولايات المتحدة — الضمان الاجتماعي SSA (تقدير ~1.15%/سنة، سقف 60%)',
          en: 'USA — Social Security Est. (~1.15%/yr over 35y, max 60%)',
          baseKey: 'retAvgSalary',
          rate: 1.15,
          max: 60,
          end: 0.25,
          formulaEn: 'PIA Est. (90%/32%/15% AIME bend points, best 35 yrs) ≈ 1.15%/yr replacement',
          formulaAr: 'تقدير SSA (شرائح 90%/32%/15% لأفضل 35 سنة) ≈ 1.15%/سنة استبدال دخل'
        },
        canada: {
          region: 'americas',
          ar: 'كندا — خطة المعاشات CPP/OAS (تقدير ~1.0%/سنة، سقف 50%)',
          en: 'Canada — CPP + OAS Est. (~1.0%/yr replacement, max 50%)',
          baseKey: 'retAvgSalary',
          rate: 1.0,
          max: 50,
          end: 0.25,
          formulaEn: 'CPP (~25%–33% of pensionable avg over 40 yrs) + OAS Est. [~1.0%/yr]',
          formulaAr: 'تقدير CPP (25%–33% من متوسط الدخل خلال 40 سنة) + OAS [≈ 1.0%/سنة]'
        },
        brazil: {
          region: 'americas',
          ar: 'البرازيل — الضمان الاجتماعي INSS (60% + 2% لكل سنة فوق 20 سنة، سقف 100%)',
          en: 'Brazil — INSS Post-Reform (60% + 2%/yr over 20y, max 100%)',
          baseKey: 'retAvgSalary',
          tiered: true,
          rate: 2.8,
          max: 100,
          end: 0.25,
          formulaEn: 'All-Career Avg × (60% + 2% per year exceeding 20 yrs [15y women]), max 100%',
          formulaAr: 'متوسط المساهمات × (60% + 2% عن كل سنة فوق 20 سنة [15 للنساء])، سقف 100%'
        },
        mexico_latam: {
          region: 'americas',
          ar: 'المكسيك / تشيلي / كولومبيا (تقدير ~1.5% × السنوات، سقف 80%)',
          en: 'Mexico / Chile / Colombia (Est. ~1.5%/yr, max 80%)',
          baseKey: 'retAvgSalary',
          rate: 1.5,
          max: 80,
          end: 0.35
        },
        americas_other: {
          region: 'americas',
          ar: 'باقي دول الأمريكتين (نسبة سنوية قابلة للتعديل)',
          en: 'Other Americas Countries (editable rate %)',
          baseKey: 'retRefSalary',
          rate: 1.5,
          max: 80,
          end: 0.25
        }
      };

      var regionOrder = {
        africa: ['algeria', 'morocco_cmr', 'morocco_cnss', 'egypt', 'tunisia_cnss', 'tunisia_cnrps', 'south_africa', 'nigeria', 'africa_other'],
        asia: ['saudi', 'uae', 'jordan', 'qatar_kuwait', 'turkey', 'india', 'indonesia_malaysia', 'asia_other'],
        europe: ['france', 'germany', 'uk', 'spain', 'italy_netherlands', 'europe_other'],
        americas: ['usa', 'canada', 'brazil', 'mexico_latam', 'americas_other']
      };

      var userEditedRateOrMax = false;

      function getPresetName(p) {
        return Hasiba.getLang() === 'ar' ? p.ar : p.en;
      }
      function updateSalaryLabel(p) {
        if (el('ret-salary-lbl')) el('ret-salary-lbl').textContent = HasibaI18n.lbl(p.baseKey);
      }
      function populateCountriesForRegion(keepSelected) {
        var reg = el('ret-region') ? el('ret-region').value : 'africa';
        var list = regionOrder[reg] || regionOrder.africa;
        var sel = el('ret-mode');
        if (!sel) return;
        var prev = sel.value;
        sel.innerHTML = list.map(function (id) {
          var p = presets[id];
          return '<option value="' + id + '">' + getPresetName(p) + '</option>';
        }).join('');
        if (keepSelected && list.indexOf(prev) !== -1) {
          sel.value = prev;
        } else {
          sel.value = list[0];
        }
      }
      function applyCountryPreset() {
        var mode = el('ret-mode').value;
        var p = presets[mode] || presets.africa_other;
        userEditedRateOrMax = false;
        if (el('ret-rate')) el('ret-rate').value = p.rate;
        if (el('ret-max')) el('ret-max').value = p.max;
        updateSalaryLabel(p);
      }
      function updateArticleFormula(mode, p, ratePct, maxPct, years, salary, res) {
        var titleEl = el('ret-formula-title');
        var blockEl = el('ret-formula-block');
        var exEl = el('ret-example-box');
        var pName = getPresetName(p).split(' (')[0];
        var baseName = HasibaI18n.lbl(p.baseKey);
        var rStr = Hasiba.formatNumber(ratePct, 2) + '%';
        var mStr = Hasiba.formatNumber(maxPct, 0) + '%';
        var effPctStr = Hasiba.formatNumber(res.replacementPct, 1) + '%';
        var isAr = Hasiba.getLang() === 'ar';
        var isCustom = mode.indexOf('_other') !== -1 || userEditedRateOrMax;

        if (titleEl) {
          if (isAr) {
            titleEl.textContent = isCustom
              ? 'معادلة التقاعد المخصصة — ' + pName + ' (نسبة ' + rStr + '، سقف ' + mStr + ')'
              : p.tiered
                ? 'معادلة التقاعد التدرجية — ' + pName + ' (المعدل الفعلي ' + effPctStr + '، سقف ' + mStr + ')'
                : 'معادلة التقاعد — ' + pName + ' (' + rStr + ' × السنوات × ' + baseName + '، سقف ' + mStr + ')';
          } else {
            titleEl.textContent = isCustom
              ? 'Custom Rate Formula — ' + pName + ' (' + rStr + ' editable rate, max ' + mStr + ')'
              : p.tiered
                ? 'Tiered Pension Formula — ' + pName + ' (Effective ' + effPctStr + ', max ' + mStr + ')'
                : 'Retirement Formula — ' + pName + ' (' + rStr + ' × Years × ' + baseName + ', max ' + mStr + ')';
          }
        }
        if (blockEl) {
          var line1 = !isCustom && (isAr ? p.formulaAr : p.formulaEn)
            ? 'Monthly Pension (' + pName + ') = ' + (isAr ? p.formulaAr : p.formulaEn)
            : 'Monthly Pension (' + pName + ') = min(' + baseName + ' × ' + mStr + ', ' + baseName + ' × Years × ' + rStr + ')';
          var line2 = 'End-of-Service Benefit (Estimate) = ' + baseName + ' × Years × ' + p.end;
          blockEl.textContent = line1 + '\n' + line2;
        }
        if (exEl) {
          var rawPension = salary * years * (ratePct / 100);
          var capVal = salary * (maxPct / 100);
          if (isAr) {
            var lineCalcAr = !isCustom && p.tiered
              ? '<li>المعاش التقديري بالنظام التدرجي = <code>' + Hasiba.formatNumber(salary, 0) + ' × ' + effPctStr + '</code> ← <strong>' + Hasiba.formatNumber(res.pension, 2) + '</strong> (سقف ' + mStr + ').</li>'
              : '<li>المعاش الشهري = <code>' + Hasiba.formatNumber(salary, 0) + ' × ' + Hasiba.formatNumber(years, 1) + ' × ' + rStr + ' = ' + Hasiba.formatNumber(rawPension, 2) + '</code> ← <strong>' + Hasiba.formatNumber(res.pension, 2) + '</strong>' +
                (rawPension > capVal ? ' (مقيد بالسقف ' + mStr + ')' : ' (' + effPctStr + ' ≤ سقف ' + mStr + ')') + '.</li>';
            exEl.innerHTML =
              '<p><strong>' + pName + ':</strong> ' + Hasiba.formatNumber(years, 1) + ' سنة، ' + baseName + ' = ' + Hasiba.formatNumber(salary, 2) + '، السقف = ' + mStr + ':</p>' +
              '<ol>' + lineCalcAr +
                '<li>مكافأة نهاية الخدمة التقديرية = <code>' + Hasiba.formatNumber(salary, 0) + ' × ' + Hasiba.formatNumber(years, 1) + ' × ' + p.end + ' = ' + Hasiba.formatNumber(res.endBenefit, 2) + '</code>.</li>' +
              '</ol>';
          } else {
            var lineCalcEn = !isCustom && p.tiered
              ? '<li>Monthly Pension (Tiered Rule) = <code>' + Hasiba.formatNumber(salary, 0) + ' × ' + effPctStr + '</code> → <strong>' + Hasiba.formatNumber(res.pension, 2) + '</strong> (' + mStr + ' cap).</li>'
              : '<li>Monthly Pension = <code>' + Hasiba.formatNumber(salary, 0) + ' × ' + Hasiba.formatNumber(years, 1) + ' × ' + rStr + ' = ' + Hasiba.formatNumber(rawPension, 2) + '</code> → <strong>' + Hasiba.formatNumber(res.pension, 2) + '</strong>' +
                (rawPension > capVal ? ' (capped at ' + mStr + ')' : ' (' + effPctStr + ' ≤ ' + mStr + ' max)') + '.</li>';
            exEl.innerHTML =
              '<p><strong>' + pName + ':</strong> ' + Hasiba.formatNumber(years, 1) + ' years, ' + baseName + ' = ' + Hasiba.formatNumber(salary, 2) + ', max cap = ' + mStr + ':</p>' +
              '<ol>' + lineCalcEn +
                '<li>End-of-Service Benefit = <code>' + Hasiba.formatNumber(salary, 0) + ' × ' + Hasiba.formatNumber(years, 1) + ' × ' + p.end + ' = ' + Hasiba.formatNumber(res.endBenefit, 2) + '</code>.</li>' +
              '</ol>';
          }
        }
      }
      function run() {
        Hasiba.clearError();
        var years = numVal('ret-years');
        var salary = numVal('ret-salary');
        var mode = el('ret-mode').value;
        var p = presets[mode] || presets.africa_other;
        updateSalaryLabel(p);

        var ratePct = el('ret-rate') ? numVal('ret-rate') : p.rate;
        var maxPct = el('ret-max') ? numVal('ret-max') : p.max;
        var res;
        if (p.tiered && !userEditedRateOrMax) {
          res = MathEngine.calcRetirementTiered(mode, years, salary, p.end);
          if (!res.error && el('ret-rate') && years > 0) {
            el('ret-rate').value = Number((res.replacementPct / years).toFixed(2));
            ratePct = parseFloat(el('ret-rate').value);
          }
        } else {
          res = MathEngine.calcRetirement(years, salary, ratePct, maxPct, p.end);
        }
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('res-pension').textContent = Hasiba.formatMoney(res.pension, c);
        el('res-benefit').textContent = Hasiba.formatMoney(res.endBenefit, c);
        el('res-ratio').textContent = Hasiba.formatPercent(res.replacementPct, 1);
        Hasiba.setCopyText(HasibaI18n.lbl('retHero') + ': ' + el('res-pension').textContent + ' | ' + HasibaI18n.lbl('retBenefit') + ': ' + el('res-benefit').textContent);

        updateArticleFormula(mode, p, ratePct, maxPct, years, salary, res);

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawBarChart(el('chart-ret'), [HasibaI18n.lbl('retRefSalary'), HasibaI18n.lbl('retHero'), HasibaI18n.lbl('retBenefit')], [salary, res.pension, res.endBenefit], [tc.slate, tc.teal, tc.gold]);
      }

      if (el('ret-region')) {
        el('ret-region').addEventListener('change', function () {
          populateCountriesForRegion(false);
          applyCountryPreset();
          run();
        });
      }
      el('ret-mode').addEventListener('change', function () {
        applyCountryPreset();
        run();
      });
      ['ret-rate', 'ret-max'].forEach(function (id) {
        if (el(id)) {
          el(id).addEventListener('input', function () {
            userEditedRateOrMax = true;
            run();
          });
        }
      });
      ['ret-years', 'ret-salary'].forEach(function (id) {
        if (el(id)) el(id).addEventListener('input', run);
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        if (el('ret-region')) el('ret-region').value = 'africa';
        populateCountriesForRegion(false);
        el('ret-mode').value = 'algeria';
        el('ret-years').value = 25;
        el('ret-salary').value = 10000;
        applyCountryPreset();
        run();
      });
      populateCountriesForRegion(false);
      applyCountryPreset();
      Hasiba.onStateChange(function () {
        populateCountriesForRegion(true);
        run();
      });
      run();
    },

    'date-converter': function () {
      var mode = 'h2g';
      var daysAr = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      var daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      var hijriMonthsAr = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
      var hijriMonthsEn = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah'];
      var gregMonthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
      var gregMonthsEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

      function pad2(n) { return n < 10 ? '0' + n : String(n); }
      function populateHijriMonths() {
        var sel = el('dc-h-month');
        if (!sel) return;
        var prev = sel.value || '9';
        var isAr = Hasiba.getLang() === 'ar';
        var list = isAr ? hijriMonthsAr : hijriMonthsEn;
        sel.innerHTML = list.map(function (name, idx) {
          return '<option value="' + (idx + 1) + '">' + (idx + 1) + ' — ' + name + '</option>';
        }).join('');
        sel.value = prev;
      }

      function togglePanels() {
        if (el('dc-h2g-fields')) el('dc-h2g-fields').style.display = mode === 'h2g' ? 'grid' : 'none';
        if (el('dc-g2h-fields')) el('dc-g2h-fields').style.display = mode === 'g2h' ? 'grid' : 'none';
      }

      function setToday() {
        var now = new Date();
        var gStr = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
        if (el('dc-g-date')) el('dc-g-date').value = gStr;
        var hToday = MathEngine.gregorianToHijriExact(now.getFullYear(), now.getMonth() + 1, now.getDate());
        if (!hToday.error) {
          if (el('dc-h-year')) el('dc-h-year').value = hToday.year;
          if (el('dc-h-month')) el('dc-h-month').value = String(hToday.month);
          if (el('dc-h-day')) el('dc-h-day').value = hToday.day;
        }
      }

      if (el('dc-g-date') && !el('dc-g-date').value) {
        var nowInit = new Date();
        el('dc-g-date').value = nowInit.getFullYear() + '-' + pad2(nowInit.getMonth() + 1) + '-' + pad2(nowInit.getDate());
      }

      function run() {
        Hasiba.clearError();
        var isAr = Hasiba.getLang() === 'ar';
        var dowList = isAr ? daysAr : daysEn;
        var hMonths = isAr ? hijriMonthsAr : hijriMonthsEn;
        var gMonths = isAr ? gregMonthsAr : gregMonthsEn;
        var hY, hM, hD, gY, gM, gD, dowIdx, utcMs, clampedNote = false;

        if (mode === 'h2g') {
          hY = parseInt(el('dc-h-year').value, 10);
          hM = parseInt(el('dc-h-month').value, 10);
          hD = parseInt(el('dc-h-day').value, 10);
          var resH = MathEngine.hijriToGregorian(hY, hM, hD);
          if (resH.error) return Hasiba.showError(HasibaI18n.lbl(resH.error));
          gY = resH.year; gM = resH.month; gD = resH.day;
          hY = resH.hijri.year; hM = resH.hijri.month; hD = resH.hijri.day;
          dowIdx = resH.dayOfWeek;
          utcMs = resH.utcMs;
          clampedNote = !!resH.clampedTo29;
        } else {
          var gVal = el('dc-g-date').value;
          if (!gVal) return Hasiba.showError(HasibaI18n.lbl('dcInvalidGreg'));
          var parts = gVal.split('-');
          if (parts.length !== 3) return Hasiba.showError(HasibaI18n.lbl('dcInvalidGreg'));
          gY = parseInt(parts[0], 10);
          gM = parseInt(parts[1], 10);
          gD = parseInt(parts[2], 10);
          var resG = MathEngine.gregorianToHijriExact(gY, gM, gD);
          if (resG.error) return Hasiba.showError(HasibaI18n.lbl(resG.error));
          hY = resG.year; hM = resG.month; hD = resG.day;
          dowIdx = resG.dayOfWeek;
          utcMs = resG.utcMs;
        }

        var dowName = dowList[dowIdx] || '';
        var hMonthName = hMonths[hM - 1] || String(hM);
        var gMonthName = gMonths[gM - 1] || String(gM);
        var hijriFull = hD + ' ' + hMonthName + ' ' + hY + (isAr ? ' هـ' : ' AH');
        var gregFull = dowName + ', ' + gD + ' ' + gMonthName + ' ' + gY;
        var diffDays = MathEngine.calcDateDiffDays(utcMs);
        var diffText;
        if (diffDays === 0) diffText = HasibaI18n.lbl('dcDiffToday');
        else if (diffDays > 0) diffText = HasibaI18n.lbl('dcDiffAhead') + Hasiba.formatNumber(diffDays, 0) + HasibaI18n.lbl('dcDaysSuffixFuture');
        else diffText = HasibaI18n.lbl('dcDiffAgo') + Hasiba.formatNumber(Math.abs(diffDays), 0) + HasibaI18n.lbl('dcDaysSuffixPast');

        el('res-dc-hero').textContent = mode === 'h2g' ? gregFull : hijriFull;
        el('res-dc-sub').textContent = mode === 'h2g' ? hijriFull : gregFull;
        el('res-dc-dow').textContent = dowName;
        el('res-dc-hmonth').textContent = hMonthName + ' (' + hM + ')';
        el('res-dc-gmonth').textContent = gMonthName + ' (' + gM + ')';
        el('res-dc-diff').textContent = diffText;

        var clampEl = el('dc-clamp-note');
        if (clampEl) clampEl.style.display = clampedNote ? 'block' : 'none';

        var gIso = gY + '-' + pad2(gM) + '-' + pad2(gD);
        var hIso = hY + '-' + pad2(hM) + '-' + pad2(hD);
        el('dc-summary-body').innerHTML = [
          [HasibaI18n.lbl('dcRowHijriFull'), hijriFull],
          [HasibaI18n.lbl('dcRowGregFull'), gregFull],
          [HasibaI18n.lbl('dcDowLbl'), dowName],
          [HasibaI18n.lbl('dcRowIso'), gIso + ' / ' + hIso + ' AH'],
          [HasibaI18n.lbl('dcDiffLbl'), diffText]
        ].map(function (r) {
          return '<tr><td>' + r[0] + '</td><td class="tabular">' + r[1] + '</td></tr>';
        }).join('');

        Hasiba.setCopyText(hijriFull + ' = ' + gregFull);
      }

      document.querySelectorAll('[data-dc-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('[data-dc-mode]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          mode = btn.dataset.dcMode;
          togglePanels();
          run();
        });
      });

      ['dc-h-year', 'dc-h-month', 'dc-h-day', 'dc-g-date'].forEach(function (id) {
        if (el(id)) {
          el(id).addEventListener('input', run);
          el(id).addEventListener('change', run);
        }
      });
      if (el('dc-today-btn')) el('dc-today-btn').addEventListener('click', function () { setToday(); run(); });
      if (el('dc-ramadan-btn')) el('dc-ramadan-btn').addEventListener('click', function () {
        mode = 'h2g';
        document.querySelectorAll('[data-dc-mode]').forEach(function (b) { b.classList.toggle('active', b.dataset.dcMode === 'h2g'); });
        togglePanels();
        el('dc-h-year').value = 1447;
        el('dc-h-month').value = '9';
        el('dc-h-day').value = 1;
        run();
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('dc-h-year').value = 1447;
        el('dc-h-month').value = '9';
        el('dc-h-day').value = 1;
        var nowR = new Date();
        el('dc-g-date').value = nowR.getFullYear() + '-' + pad2(nowR.getMonth() + 1) + '-' + pad2(nowR.getDate());
        run();
      });

      populateHijriMonths();
      togglePanels();
      Hasiba.onStateChange(function () { populateHijriMonths(); run(); });
      run();
    },

    'vat-calculator': function () {
      var mode = 'add';
      var countryRates = {
        saudi: 15,
        uae: 5,
        egypt: 14,
        algeria: 19,
        morocco: 20,
        other: 15
      };

      function syncCountry() {
        var code = el('vat-country').value;
        if (code !== 'other' && typeof countryRates[code] === 'number') {
          el('vat-rate').value = countryRates[code];
        }
      }

      function run() {
        Hasiba.clearError();
        var amt = numVal('vat-amount');
        var rate = el('vat-rate').value === '' ? 0 : numVal('vat-rate');
        var res = MathEngine.calcVAT(amt, rate, mode);
        if (res.error) return Hasiba.showError(res.error);

        var c = Hasiba.getCurrency();
        el('res-vat-hero-lbl').textContent = mode === 'remove'
          ? HasibaI18n.lbl('vatHeroRemove')
          : HasibaI18n.lbl('vatHeroAdd');
        el('res-vat-hero').textContent = mode === 'remove'
          ? Hasiba.formatMoney(res.net, c)
          : Hasiba.formatMoney(res.total, c);

        el('res-vat-net').textContent = Hasiba.formatMoney(res.net, c);
        el('res-vat-amt').textContent = Hasiba.formatMoney(res.vat, c);
        el('res-vat-total').textContent = Hasiba.formatMoney(res.total, c);

        Hasiba.setCopyText(
          HasibaI18n.lbl('copyVatPrefix') +
          HasibaI18n.lbl('vatNetLbl') + ': ' + el('res-vat-net').textContent + ' | ' +
          HasibaI18n.lbl('vatAmtLbl') + ': ' + el('res-vat-amt').textContent + ' | ' +
          HasibaI18n.lbl('vatGrossLbl') + ': ' + el('res-vat-total').textContent
        );

        el('vat-body').innerHTML = [
          [HasibaI18n.lbl('vatNetLbl'), res.net],
          [HasibaI18n.lbl('vatAmtLbl') + ' (' + Hasiba.formatNumber(res.ratePct, 2) + '%)', res.vat],
          [HasibaI18n.lbl('vatGrossLbl'), res.total]
        ].map(function (r) {
          return '<tr><td>' + r[0] + '</td><td class="tabular">' + Hasiba.formatMoney(r[1], c) + '</td></tr>';
        }).join('');

        var tc = HasibaCharts.getThemeColors();
        HasibaCharts.drawPieChart(el('chart-vat'), [
          { label: HasibaI18n.lbl('vatNetLbl'), value: res.net, color: tc.teal },
          { label: HasibaI18n.lbl('vatAmtLbl'), value: res.vat, color: tc.gold }
        ]);
      }

      document.querySelectorAll('[data-vat-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('[data-vat-mode]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          mode = btn.dataset.vatMode;
          run();
        });
      });

      el('vat-country').addEventListener('change', function () {
        syncCountry();
        run();
      });
      el('vat-rate').addEventListener('input', function () {
        var rVal = parseFloat(el('vat-rate').value);
        var cCode = el('vat-country').value;
        if (cCode !== 'other' && rVal !== countryRates[cCode]) {
          el('vat-country').value = 'other';
        }
        run();
      });
      el('vat-amount').addEventListener('input', run);
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        mode = 'add';
        document.querySelectorAll('[data-vat-mode]').forEach(function (b) { b.classList.toggle('active', b.dataset.vatMode === 'add'); });
        el('vat-country').value = 'saudi';
        el('vat-amount').value = 1000;
        syncCountry();
        run();
      });

      syncCountry();
      Hasiba.onStateChange(run);
      run();
    },

    'discount-profit-calculator': function () {
      var mode = 'discount';

      function togglePanels() {
        el('dp-discount-fields').style.display = mode === 'discount' ? 'grid' : 'none';
        el('dp-profit-fields').style.display = mode === 'profit' ? 'grid' : 'none';
        el('dp-discount-metrics').style.display = mode === 'discount' ? 'grid' : 'none';
        el('dp-profit-metrics').style.display = mode === 'profit' ? 'grid' : 'none';
      }

      function run() {
        Hasiba.clearError();
        var c = Hasiba.getCurrency();
        var tc = HasibaCharts.getThemeColors();
        if (mode === 'discount') {
          var orig = numVal('dp-orig');
          var disc = el('dp-disc').value === '' ? 0 : numVal('dp-disc');
          var resD = MathEngine.calcDiscount(orig, disc);
          if (resD.error) return Hasiba.showError(resD.error);

          el('res-dp-hero-lbl').textContent = HasibaI18n.lbl('dpFinalPrice');
          el('res-dp-hero').textContent = Hasiba.formatMoney(resD.finalPrice, c);
          el('res-dp-save').textContent = Hasiba.formatMoney(resD.savings, c);
          el('res-dp-paid').textContent = Hasiba.formatPercent(resD.paidPct, 2);

          if (el('dp-chart-title')) el('dp-chart-title').textContent = HasibaI18n.lbl('dpChartDiscountTitle');
          HasibaCharts.drawPieChart(el('chart-dp'), [
            { label: HasibaI18n.lbl('dpFinalPrice'), value: resD.finalPrice, color: tc.teal },
            { label: HasibaI18n.lbl('dpYouSave'), value: resD.savings, color: tc.gold }
          ]);
          Hasiba.setCopyText(HasibaI18n.lbl('dpFinalPrice') + ': ' + el('res-dp-hero').textContent + ' | ' + HasibaI18n.lbl('dpYouSave') + ': ' + el('res-dp-save').textContent);
        } else {
          var cost = numVal('dp-cost');
          var sell = numVal('dp-sell');
          var resP = MathEngine.calcProfitMargin(cost, sell);
          if (resP.error) return Hasiba.showError(resP.error);

          el('res-dp-hero-lbl').textContent = resP.profit >= 0 ? HasibaI18n.lbl('dpProfitAmt') : HasibaI18n.lbl('dpLossLbl');
          el('res-dp-hero').textContent = Hasiba.formatMoney(resP.profit, c);
          el('res-dp-margin').textContent = Hasiba.formatPercent(resP.marginPct, 2);
          el('res-dp-markup').textContent = Hasiba.formatPercent(resP.markupPct, 2);

          if (el('dp-chart-title')) el('dp-chart-title').textContent = HasibaI18n.lbl('dpChartProfitTitle');
          HasibaCharts.drawBarChart(el('chart-dp'), [
            HasibaI18n.lbl('dpCostPrice'),
            HasibaI18n.lbl('dpSellPrice'),
            HasibaI18n.lbl('dpProfitAmt')
          ], [resP.costPrice, resP.sellingPrice, Math.max(0, resP.profit)], [tc.slate, tc.teal, tc.gold]);
          Hasiba.setCopyText(
            HasibaI18n.lbl('dpProfitAmt') + ': ' + el('res-dp-hero').textContent +
            ' | Margin: ' + el('res-dp-margin').textContent +
            ' | Markup: ' + el('res-dp-markup').textContent
          );
        }
      }

      document.querySelectorAll('[data-dp-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('[data-dp-mode]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          mode = btn.dataset.dpMode;
          togglePanels();
          run();
        });
      });

      ['dp-orig', 'dp-disc', 'dp-cost', 'dp-sell'].forEach(function (id) {
        if (el(id)) el(id).addEventListener('input', run);
      });
      el('calc-btn').addEventListener('click', run);
      el('reset-btn').addEventListener('click', function () {
        el('dp-orig').value = 500; el('dp-disc').value = 20;
        el('dp-cost').value = 80; el('dp-sell').value = 100;
        run();
      });

      togglePanels();
      Hasiba.onStateChange(run);
      run();
    },

    'ovulation-calculator': function () {
      var viewYear = null;
      var viewMonth = null; // 0..11
      var lastRes = null;

      function pad2(n) { return n < 10 ? '0' + n : String(n); }
      function defaultLmp() {
        var d = new Date(Date.now() - 5 * 86400000);
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
      }
      if (el('ov-lmp') && !el('ov-lmp').value) el('ov-lmp').value = defaultLmp();

      function fmtUtcDate(utcMs) {
        var dt = new Date(utcMs);
        return dt.toLocaleDateString(Hasiba.getLocale(), {
          timeZone: 'UTC',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      }

      function renderCalendar() {
        if (!lastRes || viewYear === null || viewMonth === null) return;
        var grid = el('ov-calendar-grid');
        var titleEl = el('ov-cal-month-title');
        if (!grid || !titleEl) return;

        var firstUtc = new Date(Date.UTC(viewYear, viewMonth, 1));
        titleEl.textContent = firstUtc.toLocaleDateString(Hasiba.getLocale(), {
          timeZone: 'UTC',
          year: 'numeric',
          month: 'long'
        });

        var isAr = Hasiba.getLang() === 'ar';
        var dowShort = isAr
          ? ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
          : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        var html = dowShort.map(function (d) {
          return '<div class="ov-cal-dow">' + d + '</div>';
        }).join('');

        var startPad = firstUtc.getUTCDay();
        for (var p = 0; p < startPad; p++) {
          html += '<div class="ov-cal-day is-empty" aria-hidden="true"></div>';
        }

        var daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
        var now = new Date();
        var todayUtcMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

        for (var day = 1; day <= daysInMonth; day++) {
          var dayMs = Date.UTC(viewYear, viewMonth, day);
          var cls = ['ov-cal-day'];
          var tag = '';
          if (dayMs === todayUtcMs) cls.push('is-today');

          if (dayMs === lastRes.ovulationMs) {
            cls.push('is-ovulation');
            tag = '★';
          } else if (dayMs >= lastRes.fertileStartMs && dayMs <= lastRes.fertileEndMs) {
            cls.push('is-fertile');
            tag = 'F';
          } else if (dayMs === lastRes.nextPeriodMs) {
            cls.push('is-next-period');
            tag = '●';
          } else if (dayMs >= lastRes.lmpMs && dayMs <= lastRes.periodEndMs) {
            cls.push('is-period');
            tag = 'P';
          }

          html += '<div class="' + cls.join(' ') + '">' +
            '<span>' + day + '</span>' +
            (tag ? '<span class="ov-cal-tag">' + tag + '</span>' : '<span class="ov-cal-tag">&nbsp;</span>') +
          '</div>';
        }
        grid.innerHTML = html;
      }

      function run(resetCalendarMonth) {
        Hasiba.clearError();
        var res = MathEngine.calcOvulation(el('ov-lmp').value, numVal('ov-cycle'));
        if (res.error) return Hasiba.showError(res.error === 'ovInvalidCycle' ? HasibaI18n.lbl('ovInvalidCycle') : res.error);
        lastRes = res;

        el('res-ov-date').textContent = fmtUtcDate(res.ovulationMs);
        el('res-ov-fertile').textContent = fmtUtcDate(res.fertileStartMs) + ' – ' + fmtUtcDate(res.fertileEndMs);
        el('res-ov-next').textContent = fmtUtcDate(res.nextPeriodMs);
        el('res-ov-day').textContent = HasibaI18n.lbl('ovDayWord') + ' ' + res.ovulationDayIndex + ' / ' + res.cycleLength;

        Hasiba.setCopyText(
          HasibaI18n.lbl('ovHeroLbl') + ': ' + el('res-ov-date').textContent +
          ' | ' + HasibaI18n.lbl('ovFertileLbl') + ': ' + el('res-ov-fertile').textContent +
          ' | ' + HasibaI18n.lbl('ovNextPeriodLbl') + ': ' + el('res-ov-next').textContent
        );

        if (resetCalendarMonth || viewYear === null) {
          var ovDt = new Date(res.ovulationMs);
          viewYear = ovDt.getUTCFullYear();
          viewMonth = ovDt.getUTCMonth();
        }
        renderCalendar();
      }

      el('ov-lmp').addEventListener('input', function () { run(true); });
      el('ov-cycle').addEventListener('input', function () { run(true); });
      el('calc-btn').addEventListener('click', function () { run(true); });
      el('reset-btn').addEventListener('click', function () {
        el('ov-lmp').value = defaultLmp();
        el('ov-cycle').value = 28;
        run(true);
      });
      if (el('ov-cal-prev')) {
        el('ov-cal-prev').addEventListener('click', function () {
          if (viewMonth === 0) { viewYear -= 1; viewMonth = 11; } else { viewMonth -= 1; }
          renderCalendar();
        });
      }
      if (el('ov-cal-next')) {
        el('ov-cal-next').addEventListener('click', function () {
          if (viewMonth === 11) { viewYear += 1; viewMonth = 0; } else { viewMonth += 1; }
          renderCalendar();
        });
      }

      Hasiba.onStateChange(function () { run(false); });
      run(true);
    },

    'scientific-calculator': function () {
      var HISTORY_KEY = 'hasiba_sci_history';
      var expr = '';
      var resultStr = '0';
      var lastValue = 0;
      var hasEvaluated = false;
      var angleMode = 'DEG';
      var memoryVal = 0;
      var history = [];

      try {
        var saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        if (Array.isArray(saved)) history = saved.slice(0, 10);
      } catch (e) {
        history = [];
      }

      function saveHistory() {
        try {
          localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 10)));
        } catch (e) {}
      }

      function formatShortNum(n) {
        if (!isFinite(n) || isNaN(n)) return '0';
        var cleaned = Math.abs(n) < 1e-13 ? 0 : Number(n.toPrecision(10));
        if (Math.abs(cleaned) < 1e-13) return '0';
        return String(cleaned);
      }

      function renderDisplay() {
        if (el('sci-expr')) el('sci-expr').textContent = expr || ' ';
        if (el('sci-result')) el('sci-result').textContent = resultStr;
        if (el('sci-deg-btn')) {
          el('sci-deg-btn').classList.toggle('active', angleMode === 'DEG');
          el('sci-deg-btn').setAttribute('aria-pressed', angleMode === 'DEG' ? 'true' : 'false');
        }
        if (el('sci-rad-btn')) {
          el('sci-rad-btn').classList.toggle('active', angleMode === 'RAD');
          el('sci-rad-btn').setAttribute('aria-pressed', angleMode === 'RAD' ? 'true' : 'false');
        }
        var memBadge = el('sci-mem-badge');
        if (memBadge) {
          memBadge.textContent = 'M: ' + formatShortNum(memoryVal);
          memBadge.style.opacity = memoryVal !== 0 ? '1' : '0.6';
        }
        Hasiba.setCopyText((expr ? expr + ' = ' : '') + resultStr);
      }

      function renderHistory() {
        var list = el('sci-history-list');
        if (!list) return;
        if (!history.length) {
          list.innerHTML = '<div style="font-size:0.86rem;color:var(--text-muted);padding:12px 4px;">' +
            HasibaI18n.lbl('sciHistoryEmpty') + '</div>';
          return;
        }
        var copyLabel = HasibaI18n.lbl('sciCopyHistoryBtn');
        list.innerHTML = history.map(function (item, idx) {
          return '<div class="sci-history-item" dir="ltr">' +
            '<button type="button" class="sci-history-load" data-sci-hist-idx="' + idx + '">' +
              '<div class="sci-history-expr">' + escapeHtml(item.expr) + ' (' + escapeHtml(item.mode || 'DEG') + ')</div>' +
              '<div class="sci-history-val">= ' + escapeHtml(item.result) + '</div>' +
            '</button>' +
            '<button type="button" class="btn btn-secondary" style="min-height:32px;padding:4px 10px;font-size:0.78rem;flex:0 0 auto;" data-sci-copy-idx="' + idx + '">' + escapeHtml(copyLabel) + '</button>' +
          '</div>';
        }).join('');

        list.querySelectorAll('[data-sci-hist-idx]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var item = history[parseInt(btn.getAttribute('data-sci-hist-idx'), 10)];
            if (!item) return;
            Hasiba.clearError();
            expr = item.expr;
            resultStr = item.result;
            lastValue = parseFloat(item.result);
            if (!isFinite(lastValue)) lastValue = 0;
            if (item.mode === 'DEG' || item.mode === 'RAD') angleMode = item.mode;
            hasEvaluated = true;
            renderDisplay();
          });
        });

        list.querySelectorAll('[data-sci-copy-idx]').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var item = history[parseInt(btn.getAttribute('data-sci-copy-idx'), 10)];
            if (!item) return;
            var txt = item.expr + ' = ' + item.result;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(txt).then(function () {
                Hasiba.showToast(HasibaI18n.t('copied'));
              }).catch(function () {});
            } else {
              Hasiba.setCopyText(txt);
              Hasiba.copyResult();
            }
          });
        });
      }

      function escapeHtml(s) {
        return String(s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function resetEvaluatedIfValueStart() {
        if (hasEvaluated) {
          expr = '';
          hasEvaluated = false;
        }
      }

      function continueIfOperator() {
        if (hasEvaluated) {
          expr = resultStr;
          hasEvaluated = false;
        }
      }

      function appendToken(tok) {
        Hasiba.clearError();
        var isBinaryOp = tok === '+' || tok === '-' || tok === '×' || tok === '÷' || tok === '^' || tok === '^2' || tok === '^3' || tok === '!' || tok === '%';
        if (tok === 'E') {
          if (hasEvaluated) {
            expr = resultStr + 'E';
            hasEvaluated = false;
          } else if (!expr || /[+\-×÷^(]$/.test(expr)) {
            expr += '1E';
          } else if (!/[eE][+-]?\d*$/.test(expr)) {
            expr += 'E';
          }
          renderDisplay();
          return;
        }

        if (isBinaryOp) {
          continueIfOperator();
          if (!expr) {
            if (tok === '-') {
              expr = '-';
              renderDisplay();
            }
            return;
          }
          // Replace trailing binary operator cleanly when switching +, -, ×, ÷, ^
          if (/^[+\-×÷^]$/.test(tok) && /[+\-×÷^]$/.test(expr)) {
            if (!(tok === '-' && /[×÷^(E]$/.test(expr))) {
              expr = expr.slice(0, -1) + tok;
              renderDisplay();
              return;
            }
          }
          expr += tok;
        } else {
          resetEvaluatedIfValueStart();
          expr += tok;
        }
        renderDisplay();
      }

      function applyPrefixWrap(fnCall) {
        Hasiba.clearError();
        if (hasEvaluated && resultStr !== '—') {
          expr = fnCall + resultStr + ')';
          hasEvaluated = false;
          evaluateNow();
          return;
        }
        expr += fnCall;
        renderDisplay();
      }

      function applyReciprocal() {
        Hasiba.clearError();
        if (hasEvaluated && resultStr !== '—') {
          expr = '1/(' + resultStr + ')';
          hasEvaluated = false;
          evaluateNow();
          return;
        }
        if (!expr) {
          expr = '1/(';
        } else {
          expr = '1/(' + expr + ')';
        }
        renderDisplay();
      }

      function toggleSign() {
        Hasiba.clearError();
        if (hasEvaluated && resultStr !== '—') {
          var v = parseFloat(resultStr);
          if (isFinite(v)) {
            var flipped = v === 0 ? 0 : -v;
            resultStr = formatShortNum(flipped);
            expr = resultStr;
            lastValue = flipped;
            renderDisplay();
          }
          return;
        }
        if (!expr) {
          expr = '-';
        } else if (expr.charAt(0) === '-' && !/[+×÷^]/.test(expr.slice(1))) {
          expr = expr.slice(1);
        } else {
          expr = '-(' + expr + ')';
        }
        renderDisplay();
      }

      function evaluateNow() {
        Hasiba.clearError();
        var target = expr || resultStr;
        if (!target) return;
        var out = MathEngine.evalScientific(target, angleMode);
        if (out.error) {
          Hasiba.showError(HasibaI18n.lbl(out.error));
          return;
        }
        resultStr = out.formatted;
        lastValue = out.value;
        hasEvaluated = true;

        var recordExpr = expr || target;
        if (!history.length || history[0].expr !== recordExpr || history[0].result !== resultStr || history[0].mode !== angleMode) {
          history.unshift({ expr: recordExpr, result: resultStr, mode: angleMode });
          if (history.length > 10) history = history.slice(0, 10);
          saveHistory();
        }
        renderDisplay();
        renderHistory();
      }

      function getCurrentNumericValue() {
        if (expr && !hasEvaluated) {
          var test = MathEngine.evalScientific(expr, angleMode);
          if (!test.error) return test.value;
        }
        var parsed = parseFloat(resultStr);
        return isFinite(parsed) ? parsed : 0;
      }

      // Bind angle toggle
      if (el('sci-deg-btn')) {
        el('sci-deg-btn').addEventListener('click', function () {
          angleMode = 'DEG';
          renderDisplay();
        });
      }
      if (el('sci-rad-btn')) {
        el('sci-rad-btn').addEventListener('click', function () {
          angleMode = 'RAD';
          renderDisplay();
        });
      }

      // Bind memory buttons
      document.querySelectorAll('[data-sci-mem]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Hasiba.clearError();
          var act = btn.getAttribute('data-sci-mem');
          if (act === 'mc') {
            memoryVal = 0;
          } else if (act === 'mr') {
            var mStr = formatShortNum(memoryVal);
            if (hasEvaluated || !expr) {
              expr = mStr;
              hasEvaluated = false;
            } else {
              expr += mStr;
            }
          } else if (act === 'mplus') {
            memoryVal += getCurrentNumericValue();
          } else if (act === 'mminus') {
            memoryVal -= getCurrentNumericValue();
          } else if (act === 'negate') {
            toggleSign();
            return;
          }
          renderDisplay();
        });
      });

      // Bind keypad buttons
      document.querySelectorAll('[data-sci-key]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-sci-key');
          if (key === 'clear') {
            Hasiba.clearError();
            expr = '';
            resultStr = '0';
            lastValue = 0;
            hasEvaluated = false;
            renderDisplay();
          } else if (key === 'back') {
            Hasiba.clearError();
            if (hasEvaluated) {
              expr = '';
              hasEvaluated = false;
            } else if (expr.length) {
              // Remove multi-char function call suffixes cleanly if at end
              var fnEnd = expr.match(/(sin⁻¹\(|cos⁻¹\(|tan⁻¹\(|sqrt\(|cbrt\(|sin\(|cos\(|tan\(|log\(|abs\(|ln\(|√\(|∛\()$/);
              expr = fnEnd ? expr.slice(0, -fnEnd[0].length) : expr.slice(0, -1);
            }
            renderDisplay();
          } else if (key === 'eq') {
            evaluateNow();
          } else if (key === 'recip') {
            applyReciprocal();
          } else if (key === 'abs(' || /^(sin|cos|tan|sin⁻¹|cos⁻¹|tan⁻¹|log|ln|√|∛)\($/.test(key)) {
            applyPrefixWrap(key);
          } else {
            appendToken(key);
          }
        });
      });

      if (el('sci-clear-history')) {
        el('sci-clear-history').addEventListener('click', function () {
          history = [];
          saveHistory();
          renderHistory();
        });
      }

      // Keyboard support (ignores global search & dropdown controls)
      document.addEventListener('keydown', function (e) {
        var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        var k = e.key;
        if (/^[0-9.()^%!]$/.test(k)) {
          e.preventDefault();
          appendToken(k);
        } else if (k === '+') {
          e.preventDefault();
          appendToken('+');
        } else if (k === '-') {
          e.preventDefault();
          appendToken('-');
        } else if (k === '*') {
          e.preventDefault();
          appendToken('×');
        } else if (k === '/') {
          e.preventDefault();
          appendToken('÷');
        } else if (k === 'Enter' || k === '=') {
          e.preventDefault();
          evaluateNow();
        } else if (k === 'Backspace') {
          e.preventDefault();
          var backBtn = document.querySelector('[data-sci-key="back"]');
          if (backBtn) backBtn.click();
        } else if (k === 'Escape') {
          e.preventDefault();
          var clrBtn = document.querySelector('[data-sci-key="clear"]');
          if (clrBtn) clrBtn.click();
        }
      });

      Hasiba.onStateChange(function () {
        renderHistory();
      });

      renderDisplay();
      renderHistory();
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var pageId = document.body.getAttribute('data-calc-id');
    if (pageId && Pages[pageId]) {
      Pages[pageId]();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
