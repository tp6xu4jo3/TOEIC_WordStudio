// Common contrasts for the relevant business senses. Leave ambiguous entries blank.
(()=>{
const pairs=`qualified unqualified
eligible ineligible
confidence insecurity
confident insecure
excellent poor
employment unemployment
employ dismiss
hire dismiss
diligent lazy
diligence laziness
diligently carelessly
familiar unfamiliar
proficient inept
attract repel
completion commencement
tidy messy
insufficient sufficient
minimum maximum
plentiful scarce
enthusiastic indifferent
exclude include
relevant irrelevant
improperly properly
inexperience experience
novice expert
simplicity complexity
adept inept
mindful oblivious
comply disobey
compliance noncompliance
disobedient obedient
obey disobey
permission prohibition
permit forbid
accessible inaccessible
approval rejection
approve reject
authorize prohibit
authorized unauthorized
legal illegal
ban allow
prohibit allow
restrict expand
legitimate illegitimate
punishment reward
negative positive
abolish establish
immediately later
constant variable
seldom often
effective ineffective
enable disable
distrust trust
stop start
finish begin
loudly quietly
busy idle
commonplace unusual
large small
ignore notice
indecisive decisive
efficiently inefficiently
directly indirectly
attendance absence
attentively inattentively
reluctantly willingly
upstairs downstairs
conclusive inconclusive
delete retain
endless finite
sincerity insincerity
proponent opponent
subordinate superior
lax strict
voluntarily involuntarily
satisfied dissatisfied
responsible irresponsible
agree disagree
confidential public
formal informal
remove add
abstract concrete
respectful disrespectful
online offline
wrap unwrap
fold unfold
least most
stationary moving
casual formal
trivial important`;
const map=new Map();
for(const line of pairs.split('\n')){
 const [a,b]=line.split(' ');
 for(const [x,y] of [[a,b],[b,a]])map.set(x,[...(map.get(x)||[]),y]);
}
window.antonymFor=w=>map.get(String(w?.en||w).toLowerCase())||[];
})();
