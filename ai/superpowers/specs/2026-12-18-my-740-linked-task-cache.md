# Links of a task show in the other task at once

**Behavior change (web).** A link is shown on both of its tasks. After a member adds or removes a
link, the links of the other task are refetched if they are cached, also when that task is in
another project; so opening it afterwards shows the link without a reload. Tasks of the same
project already behaved so. Errors keep the optimistic rollback of the current task as before; a
failed request invalidates nothing.
