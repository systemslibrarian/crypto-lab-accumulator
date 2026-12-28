def predict(scenario) -> list[bool]:
    info = scenario.info()
    today = info["set"]  # the names stand in alphabetical order, here and in "uses"
    answers = []
    for case in info["cases"]:
        if case["maker"] == "guess" or case["changed"]:
            # No random number and no changed number solves the equation.
            answers.append(False)
        elif case["maker"] == "product":
            # w^e = A: the primes in w and the primes in e must together be the primes of the set.
            answers.append(sorted(case["uses"] + case["element"]) == today)
        else:
            # Made for one digest, by the honest rule or with the trapdoor. It fits only that digest.
            answers.append(case["uses"] == today)
    return answers
