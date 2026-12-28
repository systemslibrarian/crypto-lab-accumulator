def predict(scenario) -> list[bool]:
    info = scenario.info()
    print("Today's set:", info["set"])
    answers = []

    for number, case in enumerate(info["cases"], 1):
        print(number, "| claim:", case["claim"], "| element:", case["element"])
        print("   maker:", case["maker"], "| uses:", case["uses"], "| changed:", case["changed"])

        # TODO: decide whether the verifier accepts this proof.
        # Which equation does it check, and when is that equation true for this maker?
        answers.append(False)

    # One answer for each proof, in this order: True if the verifier accepts it.
    # For now this says that the verifier rejects every proof.
    return answers
