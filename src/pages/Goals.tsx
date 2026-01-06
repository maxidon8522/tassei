          </DialogContent>
        </Dialog>
      </div>

      {/* Goal Tree */}
      {goals && goals.length > 0 ? (
        <Accordion type="multiple" defaultValue={["company", "department", "individual"]} className="space-y-2">
          {/* Company Goals */}
          <AccordionItem value="company" className="border-none">
            <AccordionTrigger className="hover:no-underline py-4 px-4 rounded-xl hover:bg-muted/50 transition-all">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏢</span>
                <span className="font-semibold text-lg">全社目標</span>
                <Badge variant="secondary" className="rounded-full">{companyGoals.length}</Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              {companyGoals.length > 0 ? (
                <div className="space-y-3">
                  {/* 全社目標のみ表示（部署目標は表示しない） */}
                  {companyGoals.filter(g => !g.parentGoalId).map(goal => {
                    // 子目標も全社目標のみ表示
                    const companyChildren = goals?.filter(cg => cg.parentGoalId === goal.id && cg.level === "company") || [];
                    return renderGoalCard(goal, 0, companyChildren);
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="text-4xl mb-2">🏢</div>
                  <p className="text-sm">まだ全社目標がありません</p>
                  {(user?.position === "ceo" || user?.position === "manager" || user?.role === "admin") && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-3 rounded-xl"
                      onClick={() => {
                        setNewGoal({ ...newGoal, level: "company" });
                        setIsCreateOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      全社目標を作成
                    </Button>
                  )}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>

          {/* Department Goals */}
          <AccordionItem value="department" className="border-none">
            <AccordionTrigger className="hover:no-underline py-4 px-4 rounded-xl hover:bg-muted/50 transition-all">
              <div className="flex items-center gap-3">
                <span className="text-2xl">👥</span>
                <span className="font-semibold text-lg">部署目標</span>
                <Badge variant="secondary" className="rounded-full">{departmentGoals.length}</Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              {departmentGoals.length > 0 ? (
                <div className="space-y-3">
                  {/* 部署目標のみ表示（親目標がない、または親目標が全社目標の場合） */}
                  {departmentGoals.filter(g => {
                    // 親目標がない場合は表示
                    if (!g.parentGoalId) return true;
                    // 親目標が全社目標の場合は表示
                    const parentLevel = getParentGoalLevel(g.parentGoalId);
                    return parentLevel === "company";
                  }).map(goal => {
                    // 子目標も部署目標のみ表示
                    const deptChildren = goals?.filter(dg => dg.parentGoalId === goal.id && dg.level === "department") || [];
                    return renderGoalCard(goal, 0, deptChildren);
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="text-4xl mb-2">👥</div>
                  <p className="text-sm">まだ部署目標がありません</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-3 rounded-xl"
                    onClick={() => {
                      setNewGoal({ ...newGoal, level: "department" });
                      setIsCreateOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    部署目標を作成
                  </Button>
                </div>
              )}
            </AccordionContent>
          </AccordionItem>

          {/* Individual Goals */}
          <AccordionItem value="individual" className="border-none">
            <AccordionTrigger className="hover:no-underline py-4 px-4 rounded-xl hover:bg-muted/50 transition-all">
              <div className="flex items-center gap-3">
                <span className="text-2xl">👤</span>
                <span className="font-semibold text-lg">個人目標</span>
                <Badge variant="secondary" className="rounded-full">{individualGoals.length}</Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              {individualGoals.length > 0 ? (
                <div className="space-y-3">
                  {/* 個人目標のみ表示（親目標がない、または親目標が部署目標の場合） */}
                  {individualGoals.filter(g => {
                    // 親目標がない場合は表示
                    if (!g.parentGoalId) return true;
                    // 親目標が部署目標の場合は表示
                    const parentLevel = getParentGoalLevel(g.parentGoalId);
                    return parentLevel === "department";
                  }).map(goal => {
                    // 子目標も個人目標のみ表示
                    const indChildren = goals?.filter(ig => ig.parentGoalId === goal.id && ig.level === "individual") || [];
                    return renderGoalCard(goal, 0, indChildren);
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="text-4xl mb-2">👤</div>
                  <p className="text-sm">まだ個人目標がありません</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-3 rounded-xl"
                    onClick={() => {
                      setNewGoal({ ...newGoal, level: "individual" });